import { describe, it, expect } from 'vitest';
import { createEventQueue } from '../src/lib/eventQueue.js';

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;

describe('eventQueue', () => {
  it('stamps an id and time on each event and persists it', () => {
    const storage = memStorage();
    const q = createEventQueue({ storage, key: 'q', send: async () => true, uuid, now: () => 1000 });
    const e = q.enqueue({ type: 'page_time', page_id: 'p1' });
    expect(e.client_event_id).toMatch(/^0000/);
    expect(e.client_ts).toBe(new Date(1000).toISOString());
    const again = createEventQueue({ storage, key: 'q', send: async () => true, uuid });
    expect(again.pending()).toBe(1);
  });

  it('sends at most 50 per batch and clears only what was confirmed', async () => {
    const sent = [];
    const q = createEventQueue({ storage: memStorage(), key: 'q', send: async (b) => { sent.push(b.length); return true; }, uuid });
    for (let i = 0; i < 120; i++) q.enqueue({ type: 'page_time' });
    await q.flush();
    expect(sent).toEqual([50, 50, 20]);
    expect(q.pending()).toBe(0);
  });

  it('keeps events when sending fails', async () => {
    const q = createEventQueue({ storage: memStorage(), key: 'q', send: async () => false, uuid });
    q.enqueue({ type: 'page_time' });
    const ok = await q.flush();
    expect(ok).toBe(false);
    expect(q.pending()).toBe(1);
  });

  it('keeps events when send throws', async () => {
    const q = createEventQueue({ storage: memStorage(), key: 'q', send: async () => { throw new Error('offline'); }, uuid });
    q.enqueue({ type: 'page_time' });
    await q.flush();
    expect(q.pending()).toBe(1);
  });

  it('drops the oldest events past the cap', () => {
    const q = createEventQueue({ storage: memStorage(), key: 'q', send: async () => true, uuid, max: 3 });
    for (let i = 0; i < 5; i++) q.enqueue({ type: 'page_time', i });
    expect(q.pending()).toBe(3);
    expect(q.peek()[0].i).toBe(2);
  });

  it('reports the age of the oldest unsent event', () => {
    let t = 0;
    const q = createEventQueue({ storage: memStorage(), key: 'q', send: async () => true, uuid, now: () => t });
    expect(q.oldestAgeMs()).toBe(0);
    q.enqueue({ type: 'page_time' });
    t = 31000;
    expect(q.oldestAgeMs()).toBe(31000);
  });

  it('survives broken storage', () => {
    const storage = { getItem: () => '{not json', setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    const q = createEventQueue({ storage, key: 'q', send: async () => true, uuid });
    expect(() => q.enqueue({ type: 'page_time' })).not.toThrow();
    expect(q.pending()).toBe(1);
  });
});
