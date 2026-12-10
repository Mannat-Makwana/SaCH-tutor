// Teacher summary: pure aggregation over raw events.

export function median(xs) {
  const a = xs.filter((x) => typeof x === 'number' && !Number.isNaN(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

const pct = (num, den) => (den ? Math.round((num / den) * 100) : null);

export function buildSummary({ events, students, content }) {
  const byId = new Map(students.map((s) => [s.id, s]));
  const of = (type) => events.filter((e) => e.type === type);

  const pages = content.chapter.pages.map((p, i) => {
    const visits = of('page_time').filter((e) => e.page_id === p.id);
    const pausedStudents = new Set(visits.filter((e) => e.payload?.over).map((e) => e.student_id));
    return {
      pageId: p.id,
      number: i + 1,
      title: p.title,
      readers: new Set(visits.map((e) => e.student_id)).size,
      paused: pausedStudents.size,
      medianSeconds: median(visits.map((e) => Number(e.payload?.visible_seconds)))
    };
  });

  const topics = content.topics.map((t) => {
    const firstChecks = of('check_answer').filter((e) => e.topic_id === t.id && (e.payload?.attempt ?? 1) === 1);
    // Chapter-end review answers arrive as practice_answer with kind 'review'
    // (the events table's type list stays unchanged).
    const answers = of('practice_answer').filter((e) => e.topic_id === t.id);
    const practice = answers.filter((e) => e.payload?.kind !== 'review');
    const review = answers.filter((e) => e.payload?.kind === 'review');
    return {
      topicId: t.id,
      title: t.title,
      checkPct: pct(firstChecks.filter((e) => e.payload?.correct).length, firstChecks.length),
      checks: firstChecks.length,
      practicePct: pct(practice.filter((e) => e.payload?.correct).length, practice.length),
      practiced: practice.length,
      reviewPct: pct(review.filter((e) => e.payload?.correct).length, review.length),
      reviewed: review.length,
      helped: new Set(of('help_shown').filter((e) => e.topic_id === t.id).map((e) => e.student_id)).size
    };
  });

  const helpIds = [...new Set(of('help_shown').map((e) => e.student_id))];
  const reportedIds = new Set(of('doubt_reported').map((e) => e.payload?.doubt_id));
  const doubts = of('doubt_asked')
    .map((e) => {
      const s = byId.get(e.student_id);
      return {
        doubtId: e.payload?.doubt_id,
        question: e.payload?.question || '',
        answer: e.payload?.answer_summary || '',
        inChapter: e.payload?.in_chapter !== false,
        reported: reportedIds.has(e.payload?.doubt_id),
        firstName: s?.first_name || 'Student',
        at: e.created_at
      };
    })
    .sort((a, b) => Number(b.reported) - Number(a.reported) || String(b.at).localeCompare(String(a.at)));

  return {
    readers: new Set(events.map((e) => e.student_id)).size,
    pages,
    topics,
    help: {
      count: helpIds.length,
      students: helpIds.map((id) => byId.get(id)).filter(Boolean).map((s) => ({ firstName: s.first_name, rollNo: s.roll_no }))
    },
    doubts: { total: doubts.length, reported: doubts.filter((d) => d.reported).length, recent: doubts.slice(0, 20) }
  };
}
