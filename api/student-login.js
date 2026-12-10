import { route, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { signToken, hashSecret, verifySecret } from './_lib/auth.js';

export const AVATARS = ['leaf', 'sun', 'moon', 'star', 'drop', 'flower'];
const STUDENT_TTL = 30 * 24 * 3600;

export function classInfo(c) {
  return { code: c.code, grade: c.grade, section: c.section, isDemo: c.is_demo, timerMode: c.timer_mode, demoSeconds: c.demo_seconds };
}

export default route(['POST'], async ({ body }) => {
  const classCode = String(body.classCode || '').trim().toUpperCase();
  const firstName = String(body.firstName || '').trim().replace(/\s+/g, ' ');
  const rollNo = String(body.rollNo || '').trim();
  const pin = body.pin ? String(body.pin).trim() : '';
  const avatar = AVATARS.includes(body.avatar) ? body.avatar : 'leaf';

  if (!/^[0-9A-Z]{1,3}-\d{4}$/.test(classCode)) fail(400, 'bad_class_code', 'Check your class code. It looks like 7A-4821.');
  if (!firstName || firstName.length > 30) fail(400, 'bad_name', 'Type your first name (up to 30 letters).');
  if (!/^[0-9A-Za-z]{1,6}$/.test(rollNo)) fail(400, 'bad_roll', 'Type your roll number (up to 6 letters or numbers).');
  if (pin && !/^\d{4}$/.test(pin)) fail(400, 'bad_pin', 'A PIN is 4 numbers.');

  const cls = must(await db().from('classes').select('*').eq('code', classCode).maybeSingle(), 'class');
  if (!cls) fail(404, 'class_not_found', 'We could not find that class code. Ask your teacher for it.');

  let student = must(
    await db().from('students').select('*').eq('class_id', cls.id).eq('roll_no', rollNo).maybeSingle(),
    'student'
  );

  if (student) {
    if (student.first_name.toLowerCase() !== firstName.toLowerCase()) {
      fail(409, 'roll_taken', 'This roll number is already used by another name in your class. Check your roll number.');
    }
    if (student.pin_hash) {
      if (!pin) fail(401, 'pin_required', 'Type your 4-number PIN.');
      if (!verifySecret(pin, student.pin_hash)) fail(401, 'pin_wrong', "That PIN doesn't match. Try again.");
    }
    must(await db().from('students').update({ last_active_at: new Date().toISOString() }).eq('id', student.id), 'student');
  } else {
    student = must(
      await db()
        .from('students')
        .insert({ class_id: cls.id, first_name: firstName, roll_no: rollNo, avatar, pin_hash: pin ? hashSecret(pin) : null, last_active_at: new Date().toISOString() })
        .select('*')
        .single(),
      'student'
    );
  }

  const token = signToken({ role: 'student', sid: student.id, cid: cls.id }, process.env.SESSION_SECRET, STUDENT_TTL);
  return {
    token,
    student: { id: student.id, firstName: student.first_name, rollNo: student.roll_no, avatar: student.avatar, hasPin: Boolean(student.pin_hash) },
    class: classInfo(cls)
  };
});
