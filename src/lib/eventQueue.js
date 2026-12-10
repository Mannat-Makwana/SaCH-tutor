// Offline-first event queue: every event is saved on the phone first,
// then sent in batches. The server ignores duplicates (client_event_id),
// so retrying is always safe.

const BATCH = 50;

function defaultUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function createEventQueue({ storage, key, send, max = 1000, uuid = defaultUuid, now = () => Date.now() }) {
  let items = load();
  let flushing = null;

  function load() {
    try {
      const raw = storage?.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function save() {
    try {
      storage?.setItem(key, JSON.stringify(items));
    } catch {
      /* storage full or blocked: keep in memory */
    }
  }

  return {
    enqueue(event) {
      const e = { ...event, client_event_id: uuid(), client_ts: new Date(now()).toISOString() };
      items.push(e);
      if (items.length > max) items = items.slice(items.length - max);
      save();
      return e;
    },
    async flush() {
      if (flushing) return flushing;
      flushing = (async () => {
        try {
          while (items.length) {
            const batch = items.slice(0, BATCH);
            let ok = false;
            try {
              ok = await send(batch);
            } catch {
              ok = false;
            }
            if (!ok) return false;
            const sent = new Set(batch.map((b) => b.client_event_id));
            items = items.filter((i) => !sent.has(i.client_event_id));
            save();
          }
          return true;
        } finally {
          flushing = null;
        }
      })();
      return flushing;
    },
    pending: () => items.length,
    peek: () => items.slice(),
    oldestAgeMs() {
      if (!items.length) return 0;
      return Math.max(0, now() - Date.parse(items[0].client_ts));
    }
  };
}
