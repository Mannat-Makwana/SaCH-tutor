import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildCatalog, pageText } from '../shared/catalog.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), 'utf8'));
const catalogJson = read('catalog.json');
const files = {};
for (const s of catalogJson.subjects) for (const f of s.chapters) files[f] = read(f);
const catalog = buildCatalog(catalogJson, files);
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

describe('catalog', () => {
  it('has Science, Maths and Social Science with 5 chapters each', () => {
    expect(catalog.subjects.map((s) => s.name)).toEqual(['Science', 'Maths', 'Social Science']);
    for (const s of catalog.subjects) expect(s.chapters).toHaveLength(5);
  });
  it('keeps the first Science chapter first, so old progress and events still match', () => {
    expect(catalog.defaultChapterId).toBe('g7-sci-plants-food');
    expect(catalog.findPage('p2').chapter.id).toBe('g7-sci-plants-food');
  });
  it('uses ids that are unique across every chapter', () => {
    const ids = catalog.chapters.flatMap((c) => [
      c.id,
      ...c.chapter.pages.map((p) => p.id),
      ...c.topics.flatMap((t) => [t.id, ...t.checks.map((q) => q.id), ...t.practice.map((q) => q.id)])
    ]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('finds a page and topic from any chapter', () => {
    expect(catalog.findPage('int-p3')).toMatchObject({ index: 2, chapter: { id: 'g7-math-integers' } });
    expect(catalog.findTopic('pan-t2').chapter.subjectId).toBe('social');
    expect(catalog.findPage('nope')).toBeNull();
  });
  it('includes worked examples in the page text the AI sees', () => {
    const page = catalog.findPage('frac-p2').page;
    expect(pageText(page)).toContain('Write 6/8 in its simplest form.');
  });
});

for (const content of catalog.chapters) {
  const chapterText = norm(content.chapter.pages.flatMap((p) => p.paragraphs).join(' '));
  describe(`${content.subjectName}: ${content.chapter.title}`, () => {
    it('has 4 pages, each linked to a topic of this chapter', () => {
      expect(content.chapter.pages).toHaveLength(4);
      for (const p of content.chapter.pages) expect(content.topics.some((t) => t.id === p.topicId && t.pageId === p.id)).toBe(true);
    });
    it('has 3 suggested doubts', () => expect(content.suggestions).toHaveLength(3));
    it('has well-formed worked examples', () => {
      for (const p of content.chapter.pages.filter((x) => x.example)) {
        expect(p.example.problem.length).toBeGreaterThan(5);
        expect(p.example.steps.length).toBeGreaterThan(0);
        expect(p.example.answer.length).toBeGreaterThan(0);
      }
    });
    for (const t of content.topics) {
      it(`${t.id}: 2 checks and 3 practice questions with valid answers`, () => {
        expect(t.checks).toHaveLength(2);
        expect(t.practice).toHaveLength(3);
        for (const q of [...t.checks, ...t.practice]) {
          expect(q.options.length).toBeGreaterThanOrEqual(2);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
        }
      });
      it(`${t.id}: complete fallback help`, () => {
        expect(t.fallback.explanation.length).toBeGreaterThan(20);
        expect(t.fallback.analogy.length).toBeGreaterThan(20);
        expect(t.fallback.remember.length).toBeGreaterThan(5);
      });
      it(`${t.id}: key sentence really appears in the chapter`, () => {
        expect(chapterText).toContain(norm(t.keySentence));
      });
    }
    it('never uses negative labels', () => {
      const all = JSON.stringify(content).toLowerCase();
      for (const w of ['slow', 'weak', 'failed', 'stupid']) expect(all).not.toContain(w);
    });
  });
}
