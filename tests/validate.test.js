import { describe, it, expect } from 'vitest';
import { scrubPII, quoteInChapter, validateExplain, validateDoubt, fixQuote, parseJsonLoose } from '../api/_lib/validate.js';
import content from '../content/grade7-science.json';

describe('scrubPII', () => {
  it('removes phone numbers', () => {
    expect(scrubPII('call me 98765 43210 ok')).toBe('call me [removed] ok');
    expect(scrubPII('my no is +91-9876543210')).toBe('my no is [removed]');
  });
  it('removes emails', () => {
    expect(scrubPII('mail asha@example.com please')).toBe('mail [removed] please');
  });
  it('keeps normal questions', () => {
    expect(scrubPII('Why is a leaf green?')).toBe('Why is a leaf green?');
  });
});

describe('quoteInChapter', () => {
  it('accepts real chapter text, ignoring case, spacing and quotes', () => {
    expect(quoteInChapter('“chlorophyll catches   sunlight”', content)).toBe(true);
  });
  it('rejects invented text', () => {
    expect(quoteInChapter('Chlorophyll is made of iron and gold.', content)).toBe(false);
  });
  it('rejects quotes that are too short to mean anything', () => {
    expect(quoteInChapter('the', content)).toBe(false);
  });
});

describe('fixQuote', () => {
  it('keeps a real quote and finds its page', () => {
    expect(fixQuote('Air moves in and out through them', 4, content)).toEqual({ quote: 'Air moves in and out through them', page: 2 });
  });
  it('swaps an invented quote for the topic key sentence', () => {
    expect(fixQuote('Leaves are made of plastic.', 2, content, 't2')).toEqual({ quote: content.topics[1].keySentence, page: 2 });
  });
  it('returns nulls when nothing fits', () => {
    expect(fixQuote('made up', null, content)).toEqual({ quote: null, page: null });
  });
});

describe('validateExplain', () => {
  const good = { explanation: 'Chlorophyll catches sunlight.', analogy: 'Like a chulha holds fire.', remember: 'Chlorophyll catches sunlight.', quote: 'x', page: 2 };
  it('accepts a good answer', () => expect(validateExplain(good)).toBeTruthy());
  it('rejects missing fields', () => expect(validateExplain({ ...good, analogy: '' })).toBeNull());
  it('rejects answers that are far too long', () => expect(validateExplain({ ...good, explanation: 'word '.repeat(200) })).toBeNull());
  it('rejects non-objects', () => expect(validateExplain('hello')).toBeNull());
});

describe('validateDoubt', () => {
  const good = { in_chapter: true, steps: ['A', 'B'], answer: 'C', page: 2, quote: 'q', follow_ups: ['x?', 'y?'] };
  it('accepts a good answer', () => expect(validateDoubt(good)).toMatchObject({ inChapter: true, steps: ['A', 'B'] }));
  it('rejects empty steps', () => expect(validateDoubt({ ...good, steps: [] })).toBeNull());
  it('limits follow ups to 3', () => expect(validateDoubt({ ...good, follow_ups: ['a', 'b', 'c', 'd'] }).followUps).toHaveLength(3));
  it('drops a page number outside the chapter', () => expect(validateDoubt({ ...good, page: 9 }).page).toBeNull());
  it('treats an old-style answer without kind as a chapter answer', () => expect(validateDoubt(good).kind).toBe('chapter'));
  it('keeps a known kind and drops page and quote outside the chapter', () =>
    expect(validateDoubt({ ...good, kind: 'general' })).toMatchObject({ kind: 'general', inChapter: false, page: null, quote: null }));
  it('accepts another chapter only if it exists', () => {
    expect(validateDoubt({ ...good, kind: 'other_chapter', other_chapter: 'ch2' }, 4, ['ch2'])).toMatchObject({ kind: 'other_chapter', otherChapter: 'ch2' });
    expect(validateDoubt({ ...good, kind: 'other_chapter', other_chapter: 'made-up' }, 4, ['ch2'])).toMatchObject({ kind: 'general', otherChapter: null });
  });
  it('maps an unknown kind using in_chapter', () => expect(validateDoubt({ ...good, kind: 'banana', in_chapter: false }).kind).toBe('off_topic'));
});

describe('parseJsonLoose', () => {
  it('parses JSON wrapped in a code fence', () => expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 }));
  it('returns null for junk', () => expect(parseJsonLoose('no json here')).toBeNull());
});
