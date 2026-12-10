import { route, requireRole, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { classInfo } from './student-login.js';

export default route(['PATCH', 'POST'], async ({ req, body }) => {
  const t = requireRole(req, 'teacher');
  const code = String(body.classCode || '').toUpperCase();
  if (!t.classes?.includes(code)) fail(403, 'forbidden', 'You can only change your own classes.');
  const patch = {};
  if (body.timerMode !== undefined) {
    if (!['demo', 'real'].includes(body.timerMode)) fail(400, 'bad_mode', 'Timer mode is demo or real.');
    patch.timer_mode = body.timerMode;
  }
  if (body.demoSeconds !== undefined) {
    const s = Number(body.demoSeconds);
    if (!Number.isInteger(s) || s < 5 || s > 600) fail(400, 'bad_seconds', 'Demo seconds must be between 5 and 600.');
    patch.demo_seconds = s;
  }
  if (!Object.keys(patch).length) fail(400, 'nothing', 'Nothing to change.');
  const cls = must(await db().from('classes').update(patch).eq('code', code).select('*').single(), 'class');
  return { class: classInfo(cls) };
});
