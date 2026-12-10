import { route, requireRole, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { classInfo } from './student-login.js';

// Lets a phone refresh its class settings (timer mode) without logging in again.
export default route(['GET'], async ({ req }) => {
  const t = requireRole(req, 'student');
  const cls = must(await db().from('classes').select('*').eq('id', t.cid).maybeSingle(), 'class');
  if (!cls) fail(401, 'unauthorized', 'Please log in again.');
  return { class: classInfo(cls) };
});
