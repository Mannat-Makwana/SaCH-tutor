import { useEffect, useState } from 'react';
import { TopBar } from '../components/ui.jsx';
import { chapterOr, topicFor } from '../lib/content.js';
import { queueFor, updateProgress } from '../lib/store.js';

export default function Check({ profile, params, go }) {
  const chapter = chapterOr(params.chapter);
  const pages = chapter.chapter.pages;
  const index = Math.min(Number(params.page) || 0, pages.length - 1);
  const page = pages[index];
  const topic = topicFor(page.topicId);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  const q = topic.checks[step];
  const pick = (i) => {
    if (picked !== null) return;
    const correct = i === q.answer;
    setPicked(i);
    queueFor(profile).enqueue({ type: 'check_answer', page_id: page.id, topic_id: topic.id, payload: { question_id: q.id, choice: i, correct, attempt: 1 } });
    if (!correct) {
      setTimeout(() => go('help', { chapter: chapter.id, page: index, questionId: q.id, choice: i }, { replace: true }), 900);
    }
  };
  const next = () => {
    if (step + 1 < topic.checks.length) {
      setStep(step + 1);
      setPicked(null);
    } else {
      updateProgress(profile.studentId, (p) => ({ ...p, topics: { ...p.topics, [topic.id]: 'got' } }));
      setDone(true);
    }
  };

  return (
    <>
      <TopBar title={`Quick check, page ${index + 1}`} onBack={() => go('reader', { chapter: chapter.id, page: index }, { replace: true })} />
      <main className="screen">
        {done ? (
          <section className="card" role="status">
            <h1>Yes! You got both.</h1>
            <p>You understand "{topic.title}". Keep going.</p>
            <button type="button" className="btn primary" onClick={() => go('reader', { chapter: chapter.id, page: Math.min(index + 1, pages.length - 1) }, { replace: true })}>
              {index + 1 < pages.length ? 'Next page' : 'Back to the chapter'}
            </button>
          </section>
        ) : (
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ fontSize: 19 }}>Question {step + 1} of {topic.checks.length}</h2>
            </div>
            <p style={{ fontSize: 18, fontWeight: 600 }}>{q.q}</p>
            {q.options.map((o, i) => (
              <button key={i} type="button" className={`option ${picked === i ? (i === q.answer ? 'right' : 'try') : ''}`} onClick={() => pick(i)} disabled={picked !== null && picked !== i}>
                {o}
              </button>
            ))}
            {picked !== null && picked === q.answer && (
              <>
                <p className="feedback right" role="status">Yes! You got it.</p>
                <button type="button" className="btn primary" onClick={next}>{step + 1 < topic.checks.length ? 'Next question' : 'Done'}</button>
              </>
            )}
            {picked !== null && picked !== q.answer && <p className="feedback try" role="status">Not quite. Let's look at it another way.</p>}
          </section>
        )}
      </main>
    </>
  );
}
