// Struggle detection rules. Pure functions: no DOM, no clock of their own.
// The check is only ever OFFERED; a long time on a page is not treated as confusion.

const READ_WPM = 60; // slow second-language reading pace
const REAL_FACTOR = 1.5;
const REAL_MIN_SECONDS = 20;

export function countWords(paragraphs) {
  return paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
}

export function expectedSeconds({ mode, demoSeconds, words }) {
  if (mode === 'real') {
    const base = Math.max(REAL_MIN_SECONDS, (words / READ_WPM) * 60);
    return Math.round(base * REAL_FACTOR);
  }
  return demoSeconds > 0 ? demoSeconds : 15;
}

export function shouldOffer({ visibleSeconds, expected, alreadyOffered, topicMastered }) {
  if (alreadyOffered || topicMastered) return false;
  return visibleSeconds >= expected;
}

export function isOver(visibleSeconds, expected) {
  return visibleSeconds > expected;
}

// Counts only the time the page is actually on screen.
export function createPageTimer({ now = () => Date.now() } = {}) {
  let total = 0;
  let since = null; // timestamp when it last became visible, null while hidden
  return {
    start(visible = true) {
      total = 0;
      since = visible ? now() : null;
    },
    setVisible(visible) {
      if (visible && since === null) since = now();
      else if (!visible && since !== null) {
        total += now() - since;
        since = null;
      }
    },
    visibleSeconds() {
      const live = since === null ? 0 : now() - since;
      return Math.round((total + live) / 100) / 10;
    }
  };
}
