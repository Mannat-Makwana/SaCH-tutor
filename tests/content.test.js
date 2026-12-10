import { describe, it, expect } from 'vitest';
import content from '../content/grade7-science.json';

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const chapterText = norm(content.chapter.pages.flatMap((p) => p.paragraphs).join(' '));

describe('chapter content', () => {
  it('has 4 pages, each linked to a topic', () => {
    expect(content.chapter.pages).toHaveLength(4);
    for (const p of content.chapter.pages) expect(content.topics.some((t) => t.id === p.topicId)).toBe(true);
  });

  for (const t of content.topics) {
    describe(t.id, () => {
      it('has 2 checks and 3 practice questions with valid answers', () => {
        expect(t.checks).toHaveLength(2);
        expect(t.practice).toHaveLength(3);
        for (const q of [...t.checks, ...t.practice]) {
          expect(q.options.length).toBeGreaterThanOrEqual(2);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
        }
      });
      it('has a complete fallback', () => {
        expect(t.fallback.explanation.length).toBeGreaterThan(20);
        expect(t.fallback.analogy.length).toBeGreaterThan(20);
        expect(t.fallback.remember.length).toBeGreaterThan(5);
      });
      it('has a key sentence that really appears in the chapter', () => {
        expect(chapterText).toContain(norm(t.keySentence));
      });
    });
  }

  it('uses unique question ids', () => {
    const ids = content.topics.flatMap((t) => [...t.checks, ...t.practice].map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('never uses negative labels', () => {
    const all = JSON.stringify(content).toLowerCase();
    for (const w of ['slow', 'weak', 'failed', 'stupid']) expect(all).not.toContain(w);
  });
});
