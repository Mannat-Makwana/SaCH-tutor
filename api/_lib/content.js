import { readFileSync } from 'node:fs';
import { buildCatalog, pageText as fmtPage } from '../../shared/catalog.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../../content/${f}`, import.meta.url), 'utf8'));
const catalogJson = read('catalog.json');
const files = {};
for (const s of catalogJson.subjects) for (const f of s.chapters) files[f] = read(f);

export const catalog = buildCatalog(catalogJson, files);

// Old clients send no chapter id: they only ever had the first Science chapter.
export function chapterFor(id) {
  return catalog.getChapter(id) || catalog.getChapter(catalog.defaultChapterId);
}

export function topicById(id) {
  return catalog.findTopic(id)?.topic || null;
}

export function pageText(pageId) {
  const hit = catalog.findPage(pageId);
  return hit ? fmtPage(hit.page) : '';
}

export function chapterText(chapter) {
  return catalog.chapterText(chapter);
}
