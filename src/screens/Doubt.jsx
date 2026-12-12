import { useEffect, useRef, useState } from 'react';
import { Icon, TopBar } from '../components/ui.jsx';
import { chapterOr } from '../lib/content.js';
import { api } from '../lib/api.js';
import { queueFor, updateProgress } from '../lib/store.js';

export default function Doubt({ profile, params, go, back }) {
  const [text, setText] = useState('');
  const [items, setItems] = useState([]); // {question, answer|null, error|null, reported}
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const chapter = chapterOr(params.chapter);
  const pages = chapter.chapter.pages;
  const page = Number.isInteger(params.page) ? pages[params.page] : null;
  const suggestions = chapter.suggestions || chapter.topics.slice(0, 3).map((t) => `Tell me about ${t.title.toLowerCase()}`);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [items]);
  if (!profile) return null;

  const ask = async (question) => {
    const qText = question.trim();
    if (qText.length < 2 || busy) return;
    setText('');
    setBusy(true);
    const idx = items.length;
    setItems((xs) => [...xs, { question: qText, answer: null, error: null, reported: false }]);
    try {
      const a = await api('doubt', { method: 'POST', token: profile.token, timeoutMs: 12000, body: { question: qText, chapterId: chapter.id } });
      setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, answer: a } : x)));
      queueFor(profile).enqueue({
        type: 'doubt_asked',
        chapter_id: chapter.id,
        page_id: a.page ? pages[a.page - 1]?.id : page?.id,
        payload: { doubt_id: a.doubtId, question: a.question, answer_summary: a.answer || a.steps[a.steps.length - 1], in_chapter: a.inChapter, kind: a.kind, source: a.source }
      });
      updateProgress(profile.studentId, (p) => ({ ...p, doubts: (p.doubts || 0) + 1 }));
    } catch (e) {
      const message = e.code === 'offline' ? "Chottu can't connect right now. Try again when the signal is better." : e.message;
      setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, error: message } : x)));
    } finally {
      setBusy(false);
    }
  };
  const report = (idx) => {
    const a = items[idx].answer;
    queueFor(profile).enqueue({ type: 'doubt_reported', chapter_id: chapter.id, payload: { doubt_id: a.doubtId } });
    setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, reported: true } : x)));
  };

  return (
    <>
      <TopBar title="Ask a doubt" onBack={back} />
      <main className="screen tight" style={{ paddingBottom: 8 }}>
        {items.length === 0 && (
          <section className="panel">
            <h2 style={{ fontSize: 19 }}>Stuck on something?</h2>
            <p style={{ fontSize: 15 }}>Ask Chottu anything about "{page ? page.title : chapter.chapter.title}". Chottu answers from your chapters, and tells you when something isn't in your book.</p>
            <div className="chips" style={{ marginTop: 4 }}>
              {suggestions.map((s) => (
                <button key={s} type="button" className="btn pill" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </section>
        )}
        {items.map((it, i) => (
          <div key={i} className="stack" style={{ gap: 10 }}>
            <div className="bubble">{it.question}</div>
            {!it.answer && !it.error && (
              <div className="card" aria-busy="true" aria-label="Chottu is thinking">
                <div className="skeleton" style={{ width: '70%' }} />
                <div className="skeleton" style={{ width: '90%' }} />
              </div>
            )}
            {it.error && <p className="error" role="alert">{it.error}</p>}
            {it.answer && (
              <section className="card">
                {it.answer.answer && !['greeting', 'off_topic'].includes(it.answer.kind) && <h2 style={{ fontSize: 20 }}>{it.answer.answer}</h2>}
                <ol className="steps">
                  {it.answer.steps.map((s, j) => (
                    <li key={j}>{it.answer.steps.length > 1 && <span className="n">{j + 1}</span>}<span>{s}</span></li>
                  ))}
                </ol>
                {it.answer.quote && <p className="source" style={{ paddingTop: 10, borderTop: '1px dashed var(--line-strong)' }}>From page {it.answer.page}: "{it.answer.quote}"</p>}
                {it.answer.kind === 'general' && <p className="small muted" style={{ paddingTop: 10, borderTop: '1px dashed var(--line-strong)' }}>This isn't in your book, so check it with your teacher too.</p>}
                {it.answer.otherChapter && (
                  <button type="button" className="btn haldi" onClick={() => go('reader', { chapter: it.answer.otherChapter.id, page: it.answer.otherChapter.page || 0 })}>
                    Read {it.answer.otherChapter.subjectName} chapter {it.answer.otherChapter.number}: {it.answer.otherChapter.title}
                  </button>
                )}
                {it.answer.followUps?.length > 0 && i === items.length - 1 && (
                  <div className="chips">
                    {it.answer.followUps.map((f) => (
                      <button key={f} type="button" className="btn pill" onClick={() => ask(f)} disabled={busy}>{f}</button>
                    ))}
                  </div>
                )}
                {it.answer.kind === 'greeting' ? null : it.reported ? (
                  <p className="small muted" role="status">Thanks. Your teacher will check this answer.</p>
                ) : (
                  <button type="button" className="btn link" onClick={() => report(i)}>This answer looks wrong</button>
                )}
              </section>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </main>
      <form className="bottombar" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <label htmlFor="doubt" className="tiny muted">Don't type your name or phone number.</label>
        <div className="composer">
          <input id="doubt" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your doubt" maxLength={300} autoComplete="off" />
          <button type="submit" className="send" aria-label="Send doubt" disabled={busy || text.trim().length < 2}>
            <Icon name="send" />
          </button>
        </div>
      </form>
    </>
  );
}
