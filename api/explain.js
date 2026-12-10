import { createHash } from 'node:crypto';
import { route, requireRole, fail, HttpError } from './_lib/http.js';
import { db } from './_lib/db.js';
import { catalog, topicById, pageText } from './_lib/content.js';
import { explainPrompt } from './_lib/prompts.js';
import { askJson, model } from './_lib/groq.js';
import { validateExplain, fixQuote } from './_lib/validate.js';
import { checkRate } from './_lib/ratelimit.js';

function fallback(topic, reason) {
  const page = catalog.findPage(topic.pageId).index + 1;
  return { ...topic.fallback, quote: topic.keySentence, page, source: 'fallback', reason };
}

export default route(['POST'], async ({ req, body }) => {
  const t = requireRole(req, 'student');
  const topic = topicById(body.topicId);
  if (!topic) fail(400, 'bad_topic', 'Unknown topic.');
  const content = catalog.findTopic(topic.id).chapter;
  const q = [...topic.checks, ...topic.practice].find((x) => x.id === body.questionId);
  const choice = Number(body.choice);
  if (!q || !Number.isInteger(choice) || !q.options[choice]) return fallback(topic, 'no_question');

  const key = createHash('sha256').update([content.version, topic.id, q.id, choice].join('|')).digest('hex');
  const cached = await db().from('explanation_cache').select('body').eq('key', key).maybeSingle();
  if (cached.data?.body) return { ...cached.data.body, source: 'cache' };

  try {
    await checkRate(t.sid, 'explain');
  } catch (e) {
    if (e instanceof HttpError && e.status === 429) return fallback(topic, 'rate_limited');
    throw e;
  }

  const { json, reason } = await askJson(
    explainPrompt({ pageText: pageText(topic.pageId), topicTitle: topic.title, question: q.q, chosen: q.options[choice], correct: q.options[q.answer] })
  );
  const ok = validateExplain(json);
  if (!ok) return fallback(topic, reason === 'ok' ? 'invalid' : reason);

  const { quote, page } = fixQuote(ok.quote, ok.page, content, topic.id);
  const out = { explanation: ok.explanation, analogy: ok.analogy, remember: ok.remember, quote, page };
  await db().from('explanation_cache').upsert({ key, body: out, model: model() });
  return { ...out, source: 'ai' };
});
