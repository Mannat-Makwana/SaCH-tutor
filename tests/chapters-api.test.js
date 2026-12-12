import { describe, it, expect } from 'vitest';
import { fallbackAnswer, smallTalk, findPages } from '../api/doubt.js';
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
  it('says honestly when the chapter does not cover it, in words that fit the question', () => {
    const a = fallbackAnswer('Who won the cricket match?', catalog.getChapter('g7-math-fractions'));
    expect(a).toMatchObject({ inChapter: false, kind: 'off_topic' });
    expect(a.steps[0]).toContain('cricket match');
  });
  it('points to another chapter when that one covers the question', () => {
    const a = fallbackAnswer('What is digestion?', catalog.getChapter('g7-sci-plants-food'));
    expect(a).toMatchObject({ kind: 'other_chapter', inChapter: false });
    expect(a.otherChapter).toMatchObject({ id: 'g7-sci-digestion', subjectName: 'Science', number: 2 });
  });
  it('prefers the current chapter when it covers the question', () => {
    const a = fallbackAnswer('Why are leaves green?', catalog.getChapter('g7-sci-plants-food'));
    expect(a).toMatchObject({ kind: 'chapter', page: 2 });
  });
  it('does not send a weak single-word match to another chapter', () => {
    expect(fallbackAnswer('What is the capital of India?', catalog.getChapter('g7-sci-plants-food')).kind).toBe('off_topic');
  });
  it('sends health questions to a grown-up', () => {
    const a = fallbackAnswer('I have a fever, which medicine should I take?', catalog.getChapter('g7-sci-plants-food'));
    expect(a.steps[0]).toMatch(/grown-up|doctor/);
    expect(a.otherChapter).toBeNull();
  });
});

describe('small talk', () => {
  const t = 'How plants make their food';
  it.each(['Hello', 'hi chottu', 'Namaste!', 'good morning sir'])('greets back: %s', (q) => expect(smallTalk(q, t)).toMatch(/^Hello!/));
  it('answers thanks and bye differently', () => {
    expect(smallTalk('thank you so much chottu', t)).toMatch(/welcome/);
    expect(smallTalk('bye', t)).toMatch(/^Bye/);
  });
  it('leaves real questions to the AI, even after a greeting', () => {
    expect(smallTalk('Hello, why are leaves green?', t)).toBeNull();
    expect(smallTalk('hi what is a fraction', t)).toBeNull();
  });
});

describe('page search across chapters', () => {
  it('finds the chapter a question belongs to', () => {
    expect(findPages('How do I add fractions?', catalog.getChapter('g7-sci-plants-food')).elsewhere.chapter.id).toBe('g7-math-fractions');
    expect(findPages('What is a gram panchayat?', catalog.getChapter('g7-math-area')).elsewhere.chapter.id).toBe('g7-ss-panchayat');
  });
  it('stays in the current chapter when it matches best', () => {
    const r = findPages('What are stomata?', catalog.getChapter('g7-sci-plants-food'));
    expect(r.here.chapter.id).toBe('g7-sci-plants-food');
    expect(r.elsewhere).toBeNull();
  });
});
