import { randomUUID, createHash } from 'node:crypto';
import { route, requireRole, fail } from './_lib/http.js';
import { db } from './_lib/db.js';
import { catalog, chapterFor, chapterText } from './_lib/content.js';
import { doubtPrompt } from './_lib/prompts.js';
import { askJson, model } from './_lib/groq.js';
import { validateDoubt, fixQuote, scrubPII, normalize } from './_lib/validate.js';
import { checkRate } from './_lib/ratelimit.js';
import { searchPages, libraryIndex, describeChapter } from './_lib/retrieve.js';
import { pageText } from '../shared/catalog.js';

// Follow-up questions when the AI is down: the chapter's own topic titles.
const followUpsFor = (content, skipTopicId) => content.topics.filter((t) => t.id !== skipTopicId).slice(0, 2).map((t) => `Tell me about ${t.title.toLowerCase()}`);

// Small talk is answered here, instantly and without using the AI budget.
// Only when the whole message is small talk: "Hello, why are leaves green?" still goes to the AI.
const NAME = '( (chottu|sir|madam|maam|didi|bhaiya|ji|there|friend|everyone))*';
const SMALL_TALK = [
  [new RegExp(`^(thanks?|thank (you|u)|thanku|thx|ok thanks?)( (so|very) much)?${NAME}$`), (t) => `You're welcome! Ask me anything else about "${t}".`],
  [new RegExp(`^(bye|good ?bye|see (you|u)|good night|tata)${NAME}$`), () => 'Bye! Happy reading. Come back any time you have a doubt.'],
  [new RegExp(`^(how are (you|u)|how r u|hows it going)${NAME}$`), (t) => `I'm happy and ready to help! What would you like to know about "${t}"?`],
  [new RegExp(`^(h+i+|hello+|hey+|namaste|namaskar|good (morning|afternoon|evening)|ok|okay|hmm+)${NAME}$`), (t) => `Hello! I'm Chottu. Ask me anything about "${t}".`]
];
const HEALTH = /\b(medicine|medicines|tablet|tablets|doctor|fever|sick|ill|illness|injury|injured|hurt|hurts|bleeding|pain|vomit|headache|stomach ache|cough)\b/;
export function smallTalk(question, title) {
  const q = normalize(question);
  const hit = SMALL_TALK.find(([re]) => re.test(q));
  return hit ? hit[1](title) : null;
}

// What the phone needs to offer a "read that chapter" button.
const chapterLink = (id, pageIndex = 0) => {
  const c = catalog.getChapter(id);
  return c ? { id: c.id, title: c.chapter.title, subjectName: c.subjectName, number: c.number, page: pageIndex } : null;
};

// The best page in the current chapter, and the best page anywhere else,
// if that one matches the question more closely.
export function findPages(question, content) {
  const hits = searchPages(question);
  const here = hits.find((h) => h.chapter.id === content.id) || null;
  const away = hits.find((h) => h.chapter.id !== content.id) || null;
  return { here, elsewhere: away && (!here || away.score > here.score) ? away : null };
}

// No AI available: still reply to what the child asked, using the chapters.
export function fallbackAnswer(question, content = chapterFor()) {
  const base = { answer: '', page: null, quote: null, otherChapter: null, followUps: followUpsFor(content), source: 'fallback' };
  const hello = smallTalk(question, content.chapter.title);
  if (hello) return { ...base, kind: 'greeting', inChapter: false, steps: [hello] };
  if (HEALTH.test(normalize(question))) return { ...base, kind: 'off_topic', inChapter: false, steps: ['For anything about your health, please ask a grown-up you trust or a doctor. They can help you best.'] };
  const { here, elsewhere: away } = findPages(question, content);
  // Without the AI to judge, only send the child elsewhere on a strong match.
  const elsewhere = away && away.score >= 2 ? away : null;
  if (here && !elsewhere) {
    const topic = content.topics.find((t) => t.id === here.page.topicId);
    return {
      ...base,
      kind: 'chapter',
      inChapter: true,
      steps: [`Page ${here.index + 1}, "${here.page.title}", talks about this.`, topic.fallback.explanation],
      answer: topic.fallback.remember,
      page: here.index + 1,
      quote: topic.keySentence,
      followUps: followUpsFor(content, topic.id)
    };
  }
  if (elsewhere) {
    const topic = elsewhere.chapter.topics.find((t) => t.id === elsewhere.page.topicId);
    return {
      ...base,
      kind: 'other_chapter',
      inChapter: false,
      steps: [`This is in your ${describeChapter(elsewhere.chapter)}, on page ${elsewhere.index + 1}.`, topic.fallback.explanation],
      answer: topic.fallback.remember,
      otherChapter: chapterLink(elsewhere.chapter.id, elsewhere.index)
    };
  }
  return {
    ...base,
    kind: 'off_topic',
    inChapter: false,
    steps: [`I couldn't find "${question.trim().slice(0, 60)}" in your chapters. Try asking in other words, or ask your teacher.`]
  };
}

export default route(['POST'], async ({ req, body }) => {
  const t = requireRole(req, 'student');
  const raw = String(body.question || '').trim();
  if (raw.length < 2) fail(400, 'too_short', 'Type your doubt in a few words.');
  if (raw.length > 300) fail(400, 'too_long', 'Keep your doubt under 300 letters.');
  const question = scrubPII(raw);
  const content = chapterFor(body.chapterId);
  const doubtId = randomUUID();

  const hello = smallTalk(question, content.chapter.title);
  if (hello) return { doubtId, question, chapterId: content.id, ...fallbackAnswer(question, content), source: 'local' };

  // The same question in the same chapter gets the same good answer, without
  // calling the AI again (judges and classmates often tap the same suggestions).
  const key = createHash('sha256').update(['doubt', content.id, content.version, normalize(question)].join('|')).digest('hex');
  const cached = await db().from('explanation_cache').select('body').eq('key', key).maybeSingle();
  if (cached.data?.body) return { doubtId, question, chapterId: content.id, ...cached.data.body, source: 'cache' };

  await checkRate(t.sid, 'doubt');

  const { elsewhere } = findPages(question, content);
  const related = elsewhere && { id: elsewhere.chapter.id, label: describeChapter(elsewhere.chapter), text: pageText(elsewhere.page) };
  const prompt = doubtPrompt({ chapterTitle: content.chapter.title, chapterText: chapterText(content), question, library: libraryIndex(), related });
  const { json } = await askJson(prompt, { maxTokens: 1000 });
  const ok = validateDoubt(json, content.chapter.pages.length, catalog.chapters.map((c) => c.id).filter((id) => id !== content.id));
  if (!ok) return { doubtId, question, chapterId: content.id, ...fallbackAnswer(question, content) };

  const { quote, page } = ok.inChapter ? fixQuote(ok.quote, ok.page, content) : { quote: null, page: null };
  const otherChapter = ok.otherChapter ? chapterLink(ok.otherChapter, elsewhere?.chapter.id === ok.otherChapter ? elsewhere.index : 0) : null;
  const out = { kind: ok.kind, inChapter: ok.inChapter, steps: ok.steps, answer: ok.answer, page, quote, otherChapter, followUps: ok.followUps };
  // Off-topic chat may be personal, so only learning answers are cached.
  if (['chapter', 'other_chapter', 'general'].includes(ok.kind)) {
    await db().from('explanation_cache').upsert({ key, body: out, model: model() }).then(() => {}, () => {});
  }
  return { doubtId, question, chapterId: content.id, ...out, source: 'ai' };
});
