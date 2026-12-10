import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const content = require('../../content/grade7-science.json');

export function topicById(id) {
  return content.topics.find((t) => t.id === id) || null;
}

export function pageText(pageId) {
  const p = content.chapter.pages.find((x) => x.id === pageId);
  return p ? `${p.title}\n${p.paragraphs.join(' ')}` : '';
}

export function chapterText() {
  return content.chapter.pages
    .map((p, i) => `PAGE ${i + 1}: ${p.title}\n${p.paragraphs.join(' ')}`)
    .join('\n\n');
}
