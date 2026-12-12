// Checks on everything the AI returns, plus privacy scrubbing of what we send.

const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const str = (v) => (typeof v === 'string' ? v.trim() : '');

export function scrubPII(text) {
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[removed]')
    .replace(/\+?\d[\d\s-]{8,}\d/g, '[removed]');
}

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .replace(/[“”"‘’'`]/g, '')
    .replace(/[.,;:!?()…-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pageTexts(content) {
  return content.chapter.pages.map((p) => {
    const ex = p.example ? [p.example.problem, ...p.example.steps, p.example.answer] : [];
    return normalize([...p.paragraphs, ...ex].join(' '));
  });
}

export function quoteInChapter(quote, content) {
  const q = normalize(quote || '');
  if (q.split(' ').length < 3) return false;
  return pageTexts(content).some((t) => t.includes(q));
}

// Keep a real quote (and find its page); otherwise use the topic's key sentence.
export function fixQuote(quote, page, content, topicId) {
  const q = normalize(quote || '');
  if (q.split(' ').length >= 3) {
    const idx = pageTexts(content).findIndex((t) => t.includes(q));
    if (idx >= 0) return { quote: str(quote).replace(/^["“]|["”]$/g, ''), page: idx + 1 };
  }
  let topic = topicId ? content.topics.find((t) => t.id === topicId) : null;
  if (!topic && Number.isInteger(page) && content.chapter.pages[page - 1]) {
    const tid = content.chapter.pages[page - 1].topicId;
    topic = content.topics.find((t) => t.id === tid);
  }
  if (!topic) return { quote: null, page: null };
  const pageIdx = content.chapter.pages.findIndex((p) => p.id === topic.pageId);
  return { quote: topic.keySentence, page: pageIdx + 1 };
}

export function parseJsonLoose(text) {
  if (typeof text !== 'string') return null;
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]);
  } catch {
    return null;
  }
}

export function validateExplain(o) {
  if (!o || typeof o !== 'object') return null;
  const explanation = str(o.explanation);
  const analogy = str(o.analogy);
  const remember = str(o.remember);
  if (!explanation || !analogy || !remember) return null;
  if (words(explanation) > 110 || words(analogy) > 80 || words(remember) > 30) return null;
  return { explanation, analogy, remember, quote: str(o.quote) || null, page: Number.isInteger(o.page) ? o.page : null };
}

export const DOUBT_KINDS = ['chapter', 'other_chapter', 'general', 'greeting', 'off_topic'];

export function validateDoubt(o, pageCount = 4, chapterIds = []) {
  if (!o || typeof o !== 'object') return null;
  const steps = Array.isArray(o.steps) ? o.steps.map(str).filter(Boolean).slice(0, 5) : [];
  if (!steps.length || steps.some((s) => words(s) > 45)) return null;
  let kind = DOUBT_KINDS.includes(o.kind) ? o.kind : o.in_chapter === false ? 'off_topic' : 'chapter';
  const otherChapter = kind === 'other_chapter' && chapterIds.includes(o.other_chapter) ? o.other_chapter : null;
  if (kind === 'other_chapter' && !otherChapter) kind = 'general';
  const inChapter = kind === 'chapter';
  const page = inChapter && Number.isInteger(o.page) && o.page >= 1 && o.page <= pageCount ? o.page : null;
  const followUps = Array.isArray(o.follow_ups) ? o.follow_ups.map(str).filter(Boolean).slice(0, 3) : [];
  return { kind, inChapter, steps, answer: str(o.answer), page, quote: inChapter ? str(o.quote) || null : null, otherChapter, followUps };
}
