import { useEffect, useState } from 'react';
import { Stitch, TopBar } from '../components/ui.jsx';
import { chapterOr, pageIndexOf } from '../lib/content.js';
import { queueFor, updateProgress } from '../lib/store.js';

// Chapter-end review: one question from each topic. Answers are sent as
// practice_answer events with kind 'review' (the database's event types stay the same).
export default function Review({ profile, params, go }) {
  const chapter = chapterOr(params.chapter);
  const questions = chapter.topics.map((t) => ({ topic: t, q: t.practice[1] || t.practice[0] }));
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  const done = results.length === questions.length && picked === null;
  const score = results.filter(Boolean).length;
  const toReadAgain = questions.filter((_, i) => results[i] === false);

  const pick = (i) => {
    if (picked !== null) return;
    const { topic, q } = questions[step];
    const correct = i === q.answer;
    setPicked(i);
    setResults([...results, correct]);
    queueFor(profile).enqueue({ type: 'practice_answer', page_id: topic.pageId, topic_id: topic.id, payload: { kind: 'review', question_id: q.id, choice: i, correct } });
    updateProgress(profile.studentId, (p) => ({
      ...p,
      topics: { ...p.topics, [topic.id]: correct ? 'got' : p.topics[topic.id] === 'got' ? 'got' : 'practising' }
    }));
  };
  const next = () => {
    if (step + 1 < questions.length) setStep(step + 1);
    else updateProgress(profile.studentId, (p) => ({ ...p, reviews: { ...p.reviews, [chapter.id]: { score: score, total: questions.length } } }));
    setPicked(null);
  };

  return (
    <>
      <TopBar title={`Review, ${chapter.chapter.title}`} onBack={() => go('subject', { subject: chapter.subjectId }, { replace: true })} />
      <main className="screen">
        {!started ? (
          <section className="card">
            <Stitch />
            <h1>You finished the chapter, {profile.firstName}!</h1>
            <p style={{ fontSize: 18 }}>Want to try {questions.length} quick questions, one from each part of the chapter?</p>
            <button type="button" className="btn primary big" onClick={() => setStarted(true)}>Yes, let's review</button>
            <button type="button" className="btn" onClick={() => go('subject', { subject: chapter.subjectId }, { replace: true })}>Not now</button>
          </section>
        ) : done ? (
          <section className="card" role="status">
            <h1>{score >= questions.length - 1 ? 'Got it!' : 'Good practice!'}</h1>
            <p style={{ fontSize: 18 }}>You got {score} of {questions.length}.</p>
            {toReadAgain.length > 0 && (
              <>
                <p>{score >= questions.length - 1 ? 'One more look at this page will make it stick:' : 'These pages are worth reading once more:'}</p>
                {toReadAgain.map(({ topic }) => {
                  const idx = pageIndexOf(chapter, topic.pageId);
                  return (
                    <button key={topic.id} type="button" className="btn pill haldi" onClick={() => go('reader', { chapter: chapter.id, page: idx }, { replace: true })}>
                      Page {idx + 1}: {topic.title}
                    </button>
                  );
                })}
              </>
            )}
            <button type="button" className="btn primary" onClick={() => go('subject', { subject: chapter.subjectId }, { replace: true })}>Back to {chapter.subjectName}</button>
          </section>
        ) : (
          <section className="card">
            <h2 style={{ fontSize: 19 }}>Question {step + 1} of {questions.length}</h2>
            <p style={{ fontSize: 18, fontWeight: 600 }}>{questions[step].q.q}</p>
            {questions[step].q.options.map((o, i) => {
              const q = questions[step].q;
              const cls = picked === null ? '' : i === q.answer ? 'right' : i === picked ? 'try' : '';
              return (
                <button key={i} type="button" className={`option ${cls}`} onClick={() => pick(i)} disabled={picked !== null && cls === ''}>
                  {o}
                </button>
              );
            })}
            {picked !== null && (
              <>
                <p className={`feedback ${results[step] ? 'right' : 'try'}`} role="status">
                  {results[step] ? 'Yes! You got it.' : `Not quite. The answer is "${questions[step].q.options[questions[step].q.answer]}".`}
                </p>
                <button type="button" className="btn primary" onClick={next}>{step + 1 < questions.length ? 'Next question' : 'See how I did'}</button>
              </>
            )}
          </section>
        )}
      </main>
    </>
  );
}
