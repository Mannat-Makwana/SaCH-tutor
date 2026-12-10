import { describe, it, expect } from 'vitest';
import { expectedSeconds, shouldOffer, isOver, createPageTimer, countWords } from '../src/lib/strugglePolicy.js';

describe('expectedSeconds', () => {
  it('uses the class demo seconds in demo mode', () => {
    expect(expectedSeconds({ mode: 'demo', demoSeconds: 15, words: 400 })).toBe(15);
  });
  it('uses words at 60 wpm x 1.5 in real mode', () => {
    expect(expectedSeconds({ mode: 'real', demoSeconds: 15, words: 100 })).toBe(150);
  });
  it('never expects less than 20s x 1.5 in real mode', () => {
    expect(expectedSeconds({ mode: 'real', demoSeconds: 15, words: 5 })).toBe(30);
  });
  it('falls back to 15s when demo seconds are missing', () => {
    expect(expectedSeconds({ mode: 'demo', words: 50 })).toBe(15);
  });
});

describe('shouldOffer', () => {
  const base = { visibleSeconds: 16, expected: 15, alreadyOffered: false, topicMastered: false };
  it('offers once time passes the threshold', () => expect(shouldOffer(base)).toBe(true));
  it('offers exactly at the threshold', () => expect(shouldOffer({ ...base, visibleSeconds: 15 })).toBe(true));
  it('waits before the threshold', () => expect(shouldOffer({ ...base, visibleSeconds: 14.9 })).toBe(false));
  it('never offers twice on the same page', () => expect(shouldOffer({ ...base, alreadyOffered: true })).toBe(false));
  it('does not offer when the topic is already mastered', () => expect(shouldOffer({ ...base, topicMastered: true })).toBe(false));
});

describe('isOver', () => {
  it('is true only past the expected time', () => {
    expect(isOver(15, 15)).toBe(false);
    expect(isOver(15.5, 15)).toBe(true);
  });
});

describe('createPageTimer', () => {
  it('counts only visible time', () => {
    let t = 0;
    const timer = createPageTimer({ now: () => t });
    timer.start();
    t = 5000;
    timer.setVisible(false);
    t = 65000; // screen off for a minute
    timer.setVisible(true);
    t = 70000;
    expect(timer.visibleSeconds()).toBe(10);
  });
  it('ignores repeated visibility events', () => {
    let t = 0;
    const timer = createPageTimer({ now: () => t });
    timer.start();
    t = 2000; timer.setVisible(true);
    t = 4000; timer.setVisible(false); timer.setVisible(false);
    t = 9000;
    expect(timer.visibleSeconds()).toBe(4);
  });
  it('starts hidden when the page is not visible', () => {
    let t = 0;
    const timer = createPageTimer({ now: () => t });
    timer.start(false);
    t = 10000;
    expect(timer.visibleSeconds()).toBe(0);
  });
});

describe('countWords', () => {
  it('counts words across paragraphs', () => {
    expect(countWords(['One two three.', 'Four five'])).toBe(5);
  });
});
