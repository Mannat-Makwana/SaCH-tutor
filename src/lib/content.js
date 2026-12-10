// Every chapter, bundled into the app so reading works offline.
import catalogJson from '../../content/catalog.json';
import { buildCatalog, pageText } from '../../shared/catalog.js';

const files = Object.fromEntries(
  Object.entries(import.meta.glob('../../content/grade7-*.json', { eager: true, import: 'default' })).map(([path, data]) => [path.split('/').pop(), data])
);

export const catalog = buildCatalog(catalogJson, files);
export const { subjects, chapters, getChapter, findTopic, findPage } = catalog;
export { pageText };

// The chapter a screen is about: from params, else the reader's last chapter, else the first.
export const chapterOr = (id, fallbackId) => getChapter(id) || getChapter(fallbackId) || chapters[0];
export const topicFor = (topicId) => findTopic(topicId)?.topic || null;
export const pageIndexOf = (chapter, pageId) => chapter.chapter.pages.findIndex((p) => p.id === pageId);

export const SUBJECT_ICON = { science: 'leaf', maths: 'abacus', social: 'globe' };

export function chapterStats(chapter, progress) {
  const pages = chapter.chapter.pages;
  const read = pages.map((p) => Boolean(progress.pagesRead[p.id]));
  return { read, readCount: read.filter(Boolean).length, total: pages.length, finished: Boolean(progress.finished?.[chapter.id]) };
}
