import { randomUUID } from 'node:crypto';
import { route, requireRole, fail } from './_lib/http.js';
import { chapterFor, chapterText } from './_lib/content.js';
import { doubtPrompt } from './_lib/prompts.js';
import { askJson } from './_lib/groq.js';
import { validateDoubt, fixQuote, scrubPII, normalize } from './_lib/validate.js';
import { checkRate } from './_lib/ratelimit.js';

const STOP = new Set('a an the is are was were do does did why what how when where which who to of in on at for and or but if it its this that these those can could would should will be been i my me you your we our they their them he she his her with from by as not no yes please tell about there here so than then also'.split(' '));
// Follow-up questions when the AI is down: the chapter's own topic titles.
const followUpsFor = (content, skipTopicId) => content.topics.filter((t) => t.id !== skipTopicId).slice(0, 2).map((t) => `Tell me about ${t.title.toLowerCase()}`);

// No AI available: point the child to the most relevant part of the chapter.
export function fallbackAnswer(question, content = chapterFor()) {
  const qWords = normalize(question).split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  let best = -1;
  let bestScore = 0;
  content.chapter.pages.forEach((p, i) => {
    const text = normalize(`${p.title} ${p.paragraphs.join(' ')}`);
    const score = qWords.reduce((s, w) => s + (text.includes(w.replace(/s$/, '')) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  if (best < 0) {
    return {
      inChapter: false,
      steps: ["That's a great question! Our chapter doesn't cover it yet. Ask your teacher, they'd love to hear it."],
      answer: '', page: null, quote: null, followUps: followUpsFor(content), source: 'fallback'
    };
  }
  const page = content.chapter.pages[best];
  const topic = content.topics.find((t) => t.id === page.topicId);
  return {
    inChapter: true,
    steps: [`Page ${best + 1}, "${page.title}", talks about this.`, topic.fallback.explanation],
    answer: topic.fallback.remember,
    page: best + 1,
    quote: topic.keySentence,
    followUps: followUpsFor(content, topic.id),
    source: 'fallback'
  };
}

export default route(['POST'], async ({ req, body }) => {
  const t = requireRole(req, 'student');
  const raw = String(body.question || '').trim();
  if (raw.length < 3) fail(400, 'too_short', 'Type your doubt in a few words.');
  if (raw.length > 300) fail(400, 'too_long', 'Keep your doubt under 300 letters.');
  const question = scrubPII(raw);
  const content = chapterFor(body.chapterId);
  const doubtId = randomUUID();

  await checkRate(t.sid, 'doubt');

  const { json } = await askJson(doubtPrompt({ chapterText: chapterText(content), question }), { maxTokens: 1400 });
  const ok = validateDoubt(json, content.chapter.pages.length);
  if (!ok) return { doubtId, question, chapterId: content.id, ...fallbackAnswer(question, content) };

  const { quote, page } = ok.inChapter ? fixQuote(ok.quote, ok.page, content) : { quote: null, page: null };
  return { doubtId, question, chapterId: content.id, inChapter: ok.inChapter, steps: ok.steps, answer: ok.answer, page, quote, followUps: ok.followUps, source: 'ai' };
});
