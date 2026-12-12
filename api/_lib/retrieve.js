// Small keyword search over every chapter page, so a doubt can be matched to
// the right chapter even when the child asks it from a different one.
// 15 short chapters fit in memory; no embeddings or vector store needed.
import { catalog } from './content.js';
import { normalize } from './validate.js';
import { pageText } from '../../shared/catalog.js';

const STOP = new Set('a an the is are was were do does did why what how when where which who whom to of in on at for and or but if it its this that these those can could would should will be been i my me you your we our they their them he she his her with from by as not no yes please tell about there here so than then also explain mean means meaning define give example examples some any all very more most make makes made get gets got use used much many one two'.split(' '));

export const keywords = (question) => [...new Set(normalize(question).split(' ').filter((w) => w.length > 2 && !STOP.has(w)))];
// Match a word, or the start of a longer one ("leaf" in "leaves" won't, but "digest" in "digestion" will).
const stem = (w) => (w.length > 4 ? w.replace(/(ing|es|s)$/, '') : w);

const INDEX = catalog.chapters.flatMap((chapter) =>
  chapter.chapter.pages.map((page, index) => ({
    chapter,
    page,
    index,
    title: ` ${normalize(`${chapter.chapter.title} ${page.title}`)} `,
    text: ` ${normalize(pageText(page))} `
  }))
);

// Pages ranked by how many of the question's keywords they contain.
// A word in the page or chapter title counts double.
export function searchPages(question) {
  const words = keywords(question).map(stem);
  if (!words.length) return [];
  return INDEX.map((p) => {
    let score = 0;
    for (const w of words) {
      if (p.title.includes(` ${w}`)) score += 2;
      else if (p.text.includes(` ${w}`)) score += 1;
    }
    return { ...p, score };
  })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
}

export const describeChapter = (c) => `${c.subjectName} chapter ${c.number}, "${c.chapter.title}"`;

// One line per chapter, so the AI knows what else the child can read.
// Titles only: the free Groq tier allows about 8,000 tokens a minute.
const LIBRARY = catalog.chapters.map((c) => `${c.id}: ${describeChapter(c)}`).join('\n');
export const libraryIndex = () => LIBRARY;
