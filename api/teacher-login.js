import { route, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { signToken, verifySecret } from './_lib/auth.js';
import { teacherLoginGuard } from './_lib/ratelimit.js';
import { classInfo } from './student-login.js';

const TEACHER_TTL = 12 * 3600;

function accounts() {
  try {
    const list = JSON.parse(process.env.TEACHER_ACCOUNTS || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export default route(['POST'], async ({ req, body }) => {
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  teacherLoginGuard(username || req.headers['x-forwarded-for'] || 'anon');

  const acct = accounts().find((a) => a.username === username);
  if (!acct || !verifySecret(password, acct.hash)) fail(401, 'bad_login', 'That username and password do not match.');

  const classes = must(await db().from('classes').select('*').in('code', acct.classes || []), 'classes');
  const token = signToken({ role: 'teacher', u: username, classes: acct.classes || [] }, process.env.SESSION_SECRET, TEACHER_TTL);
  return {
    token,
    teacher: { username, name: acct.name || username },
    classes: classes.sort((a, b) => Number(a.is_demo) - Number(b.is_demo) || a.code.localeCompare(b.code)).map(classInfo)
  };
});
