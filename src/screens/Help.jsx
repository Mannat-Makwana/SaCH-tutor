import { useEffect, useState } from 'react';
import { TopBar } from '../components/ui.jsx';
import { chapterOr, topicFor, pageIndexOf } from '../lib/content.js';
import { api } from '../lib/api.js';
import { queueFor, updateProgress } from '../lib/store.js';

function localFallback(chapter, topic) {
  return { ...topic.fallback, quote: topic.keySentence, page: pageIndexOf(chapter, topic.pageId) + 1, source: 'fallback' };
}

export default function Help({ profile, params, go }) {
  const chapter = chapterOr(params.chapter);
  const pages = chapter.chapter.pages;
  const index = Math.min(Number(params.page) || 0, pages.length - 1);
  const page = pages[index];
  const topic = topicFor(page.topicId);
  const [help, setHelp] = useState(null);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [firstTry, setFirstTry] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const started = performance.now();
    let alive = true;
    api('explain', { method: 'POST', token: profile.token, timeoutMs: 8000, body: { topicId: topic.id, questionId: params.questionId, choice: params.choice } })
      .catch(() => localFallback(chapter, topic))
      .then((h) => {
        if (!alive) return;
        setHelp(h);
        queueFor(profile).enqueue({ type: 'help_shown', page_id: page.id, topic_id: topic.id, payload: { source: h.source, ms: Math.round(performance.now() - started) } });
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  const q = topic.practice[step];
  const pick = (i) => {
    if (picked === q.answer) return;
    if (firstTry.length === step) {
      const correct = i === q.answer;
      setFirstTry([...firstTry, correct]);
      queueFor(profile).enqueue({ type: 'practice_answer', page_id: page.id, topic_id: topic.id, payload: { question_id: q.id, choice: i, correct } });
    }
    setPicked(i);
  };
  const next = () => {
    if (step + 1 < topic.practice.length) {
      setStep(step + 1);
      setPicked(null);
      return;
    }
    const score = firstTry.filter(Boolean).length;
    updateProgress(profile.studentId, (p) => ({ ...p, topics: { ...p.topics, [topic.id]: score >= 2 ? 'got' : 'practising' } }));
    setFinished(true);
  };
  const score = firstTry.filter(Boolean).length;

  return (
    <>
      <TopBar title={`Page ${index + 1}, ${topic.title}`} onBack={() => go('reader', { chapter: chapter.id, page: index }, { replace: true })} />
      <main className="screen tight">
        <h1 style={{ fontSize: 24 }}>Let's see it another way</h1>
        {!help ? (
          <div className="stack" aria-busy="true" aria-label="Chottu is thinking">
            <div className="skeleton" style={{ width: '90%' }} />
            <div className="skeleton" style={{ width: '75%' }} />
            <div className="skeleton" style={{ width: '82%' }} />
          </div>
        ) : (
          <div className="thread-block">
            <span className="thread-line" aria-hidden="true" />
            <div className="stack" style={{ gap: 10 }}>
              <p>{help.explanation}</p>
              <p>{help.analogy}</p>
              <p style={{ fontWeight: 600 }}>{help.remember}</p>
              {help.quote && <p className="source">From page {help.page}: "{help.quote}"</p>}
            </div>
          </div>
        )}

        {help && !finished && (
          <section className="card" aria-label="Practice">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ fontSize: 19 }}>Practice</h2>
              <span className="small muted">{step + 1} of {topic.practice.length}</span>
            </div>
            <p style={{ fontWeight: 600 }}>{q.q}</p>
            {q.options.map((o, i) => (
              <button key={i} type="button" className={`option ${picked === i ? (i === q.answer ? 'right' : 'try') : ''}`} onClick={() => pick(i)}>
                {o}
              </button>
            ))}
            {picked !== null && picked === q.answer && <p className="feedback right" role="status">Yes! You got it.</p>}
            {picked !== null && picked !== q.answer && <p className="feedback try" role="status">Not quite. Have another look and try once more.</p>}
            {picked === q.answer && (
              <button type="button" className="btn primary" onClick={next}>{step + 1 < topic.practice.length ? 'Next question' : 'Finish practice'}</button>
            )}
          </section>
        )}

        {finished && (
          <section className="card" role="status">
            <h2>{score >= 2 ? 'Well done!' : 'Good practice!'}</h2>
            <p>{score >= 2 ? `You got ${score} of 3 on the first try.` : 'You worked through all 3. Read the page once more and it will feel easier.'}</p>
            <button type="button" className="btn primary" onClick={() => go('reader', { chapter: chapter.id, page: index }, { replace: true })}>Back to page {index + 1}</button>
          </section>
        )}
      </main>
    </>
  );
}
