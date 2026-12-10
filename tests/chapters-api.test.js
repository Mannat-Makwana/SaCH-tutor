import { describe, it, expect } from 'vitest';
import { fallbackAnswer } from '../api/doubt.js';
import { catalog, chapterFor } from '../api/_lib/content.js';

describe('server chapter lookup', () => {
  it('falls back to the first Science chapter for old clients', () => {
    expect(chapterFor(undefined).id).toBe('g7-sci-plants-food');
    expect(chapterFor('not-a-chapter').id).toBe('g7-sci-plants-food');
    expect(chapterFor('g7-ss-rivers').chapter.title).toBe('Living with rivers');
  });
});

describe('doubt fallback without AI', () => {
  it('points to the right page of the chosen chapter', () => {
    const a = fallbackAnswer('What is a tributary?', catalog.getChapter('g7-ss-rivers'));
    expect(a).toMatchObject({ inChapter: true, page: 1 });
    expect(a.followUps.length).toBe(2);
  });
  it('says honestly when the chapter does not cover it', () => {
    const a = fallbackAnswer('Who won the cricket match?', catalog.getChapter('g7-math-fractions'));
    expect(a.inChapter).toBe(false);
  });
});
