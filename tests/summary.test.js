import { describe, it, expect } from 'vitest';
import { buildSummary, median } from '../api/_lib/summary.js';
import content from '../content/grade7-science.json';

const ev = (student_id, type, extra = {}) => ({ student_id, type, page_id: null, topic_id: null, payload: {}, created_at: '2026-12-10T10:00:00Z', ...extra });

describe('median', () => {
  it('handles odd, even and empty lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe('buildSummary', () => {
  const students = [{ id: 's1', first_name: 'Asha', roll_no: '12' }, { id: 's2', first_name: 'Ravi', roll_no: '27' }];
  const events = [
    ev('s1', 'page_time', { page_id: 'p2', payload: { visible_seconds: 40, over: true } }),
    ev('s1', 'page_time', { page_id: 'p2', payload: { visible_seconds: 50, over: true } }),
    ev('s2', 'page_time', { page_id: 'p2', payload: { visible_seconds: 10, over: false } }),
    ev('s1', 'check_answer', { topic_id: 't2', payload: { question_id: 't2c1', correct: false, attempt: 1 } }),
    ev('s1', 'check_answer', { topic_id: 't2', payload: { question_id: 't2c1', correct: true, attempt: 2 } }),
    ev('s2', 'check_answer', { topic_id: 't2', payload: { question_id: 't2c1', correct: true, attempt: 1 } }),
    ev('s1', 'practice_answer', { topic_id: 't2', payload: { correct: true } }),
    ev('s1', 'practice_answer', { topic_id: 't2', payload: { correct: false } }),
    ev('s1', 'help_shown', { topic_id: 't2', payload: { source: 'fallback' } }),
    ev('s1', 'help_shown', { topic_id: 't2', payload: { source: 'ai' } }),
    ev('s2', 'doubt_asked', { payload: { doubt_id: 'd1', question: 'Why green?', answer_summary: 'Chlorophyll', in_chapter: true } }),
    ev('s1', 'doubt_asked', { payload: { doubt_id: 'd2', question: 'What is stomata?', answer_summary: 'Holes', in_chapter: true } }),
    ev('s1', 'doubt_reported', { payload: { doubt_id: 'd2' } })
  ];
  const s = buildSummary({ events, students, content });

  it('counts distinct students who paused on a page', () => {
    const p2 = s.pages.find((p) => p.pageId === 'p2');
    expect(p2.paused).toBe(1);
    expect(p2.medianSeconds).toBe(40);
  });
  it('lists every chapter page, even with no data', () => {
    expect(s.pages.map((p) => p.pageId)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(s.pages[0].medianSeconds).toBeNull();
  });
  it('scores quick checks on first attempts only', () => {
    const t2 = s.topics.find((t) => t.topicId === 't2');
    expect(t2.checkPct).toBe(50);
    expect(t2.practicePct).toBe(50);
  });
  it('counts distinct students who got help, with names', () => {
    expect(s.help.count).toBe(1);
    expect(s.help.students).toEqual([{ firstName: 'Asha', rollNo: '12' }]);
  });
  it('lists doubts with reported ones first', () => {
    expect(s.doubts.total).toBe(2);
    expect(s.doubts.reported).toBe(1);
    expect(s.doubts.recent[0]).toMatchObject({ doubtId: 'd2', reported: true, firstName: 'Asha' });
  });
  it('counts active readers', () => expect(s.readers).toBe(2));
  it('keeps chapter-review answers out of practice and scores them separately', () => {
    const withReview = buildSummary({
      events: [
        ...events,
        ev('s2', 'practice_answer', { topic_id: 't2', payload: { kind: 'review', correct: true } }),
        ev('s1', 'practice_answer', { topic_id: 't2', payload: { kind: 'review', correct: false } })
      ],
      students,
      content
    });
    const t2 = withReview.topics.find((t) => t.topicId === 't2');
    expect(t2.practicePct).toBe(50);
    expect(t2.reviewPct).toBe(50);
    expect(t2.reviewed).toBe(2);
  });
});
