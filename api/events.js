import { route, requireRole, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { catalog } from './_lib/content.js';

const TYPES = new Set(['page_time', 'check_offered', 'check_accepted', 'check_declined', 'check_answer', 'help_shown', 'practice_answer', 'doubt_asked', 'doubt_reported']);
// Which chapter an event belongs to: from its page or topic, else what the phone says.
function chapterOf(e) {
  return catalog.findPage(e.page_id)?.chapter.id || catalog.findTopic(e.topic_id)?.chapter.id || catalog.getChapter(e.chapter_id)?.id || catalog.defaultChapterId;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clean(e, t) {
  if (!e || !TYPES.has(e.type) || !UUID.test(e.client_event_id || '')) return null;
  const ts = Date.parse(e.client_ts);
  if (Number.isNaN(ts)) return null;
  const payload = e.payload && typeof e.payload === 'object' ? e.payload : {};
  if (JSON.stringify(payload).length > 2000) return null;
  return {
    client_event_id: e.client_event_id,
    student_id: t.sid,
    class_id: t.cid,
    chapter_id: chapterOf(e),
    page_id: catalog.findPage(e.page_id) ? e.page_id : null,
    topic_id: catalog.findTopic(e.topic_id) ? e.topic_id : null,
    type: e.type,
    payload,
    client_ts: new Date(Math.min(ts, Date.now())).toISOString()
  };
}

export default route(['POST'], async ({ req, body }) => {
  const t = requireRole(req, 'student');
  const list = Array.isArray(body.events) ? body.events : [];
  if (list.length > 50) fail(400, 'too_many', 'Send at most 50 events at a time.');
  const rows = list.map((e) => clean(e, t)).filter(Boolean);
  if (rows.length) {
    must(await db().from('events').upsert(rows, { onConflict: 'client_event_id', ignoreDuplicates: true }), 'events');
    await db().from('students').update({ last_active_at: new Date().toISOString() }).eq('id', t.sid);
  }
  return { saved: rows.length, rejected: list.length - rows.length };
});
