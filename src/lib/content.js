import content from '../../content/grade7-science.json';

export { content };
export const pages = content.chapter.pages;
export const topicFor = (topicId) => content.topics.find((t) => t.id === topicId);
export const pageIndexOf = (pageId) => pages.findIndex((p) => p.id === pageId);
