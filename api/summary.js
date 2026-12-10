import { route, requireRole, fail } from './_lib/http.js';
import { db, must } from './_lib/db.js';
import { catalog, chapterFor } from './_lib/content.js';
import { buildSummary } from './_lib/summary.js';
import { classInfo } from './student-login.js';

export default route(['GET'], async ({ req, query }) => {
  const t = requireRole(req, 'teacher');
  const code = String(query.class || '').toUpperCase();
  if (!t.classes?.includes(code)) fail(403, 'forbidden', 'You can only see your own classes.');

  const cls = must(await db().from('classes').select('*').eq('code', code).maybeSingle(), 'class');
  if (!cls) fail(404, 'class_not_found', 'Class not found.');

  const content = chapterFor(query.chapter);
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const students = must(await db().from('students').select('id, first_name, roll_no').eq('class_id', cls.id), 'students');
  const events = must(
    await db()
      .from('events')
      .select('student_id, type, page_id, topic_id, payload, created_at')
      .eq('class_id', cls.id)
      .eq('chapter_id', content.id)
      .gte('created_at', cls.is_demo ? '2000-01-01' : since)
      .order('created_at', { ascending: false })
      .limit(20000),
    'events'
  );

  const chapter = { id: content.id, title: content.chapter.title, subject: content.subjectName };
  const chapterList = catalog.subjects.map((s) => ({ id: s.id, name: s.name, chapters: s.chapters.map((c) => ({ id: c.id, title: c.chapter.title })) }));
  return { class: classInfo(cls), students: students.length, chapter, chapters: chapterList, ...buildSummary({ events, students, content }) };
});
