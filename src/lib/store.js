// Everything kept on this phone: reader profiles, per-reader progress, per-reader event queues.
import { createEventQueue } from './eventQueue.js';
import { api } from './api.js';

const ls = (() => {
  try {
    const k = '__sach_test';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }
})();

function read(key, fallback) {
  try {
    const v = JSON.parse(ls.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    ls.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full: ignore */
  }
}

/* Profiles on this device */
export const getProfiles = () => read('sach.profiles', []);
export function saveProfile(p) {
  const list = getProfiles().filter((x) => x.studentId !== p.studentId);
  list.unshift(p);
  write('sach.profiles', list.slice(0, 12));
}
export function removeProfile(studentId) {
  write('sach.profiles', getProfiles().filter((x) => x.studentId !== studentId));
}

/* Progress per reader. Page and topic ids are unique across chapters, so
   pagesRead and topics hold every chapter; lastPageBy is per chapter.
   (lastPage is from the one-chapter version: it belongs to the first chapter.) */
const FIRST_CHAPTER = 'g7-sci-plants-food';
const emptyProgress = () => ({ lastPage: 0, lastChapter: null, lastPageBy: {}, pagesRead: {}, topics: {}, finished: {}, reviews: {}, doubts: 0 });
export const getProgress = (sid) => ({ ...emptyProgress(), ...read(`sach.progress.${sid}`, {}) });
export const lastPageIn = (p, chapterId) => p.lastPageBy?.[chapterId] ?? (chapterId === FIRST_CHAPTER ? p.lastPage || 0 : 0);
export const lastChapterOf = (p) => p.lastChapter || (Object.keys(p.pagesRead || {}).length ? FIRST_CHAPTER : null);
export function updateProgress(sid, fn) {
  const next = fn(getProgress(sid));
  write(`sach.progress.${sid}`, next);
  return next;
}

/* Event queues, one per reader, each sent with that reader's token */
const queues = new Map();
export function queueFor(profile) {
  if (!profile) return null;
  let q = queues.get(profile.studentId);
  if (!q) {
    q = createEventQueue({
      storage: ls,
      key: `sach.queue.${profile.studentId}`,
      send: async (batch) => {
        await api('events', { method: 'POST', body: { events: batch }, token: profile.token, keepalive: batch.length < 20 });
        return true;
      }
    });
    queues.set(profile.studentId, q);
  }
  return q;
}
export async function flushAll() {
  for (const p of getProfiles()) {
    const q = queueFor(p);
    if (q.pending()) await q.flush();
  }
}
export function oldestUnsentMs() {
  return Math.max(0, ...getProfiles().map((p) => queueFor(p).oldestAgeMs()));
}

/* Teacher session lives only for this browser tab */
export const getTeacher = () => {
  try {
    return JSON.parse(sessionStorage.getItem('sach.teacher'));
  } catch {
    return null;
  }
};
export const setTeacher = (t) => {
  try {
    if (t) sessionStorage.setItem('sach.teacher', JSON.stringify(t));
    else sessionStorage.removeItem('sach.teacher');
  } catch {
    /* ignore */
  }
};
