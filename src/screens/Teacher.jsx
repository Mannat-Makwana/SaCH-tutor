import { useCallback, useEffect, useState } from 'react';
import { Icon } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { getTeacher, setTeacher } from '../lib/store.js';

const fmt = (s) => (s == null ? 'none yet' : s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`);

export default function Teacher({ go }) {
  const session = getTeacher();
  const [code, setCode] = useState(session?.classes?.[0]?.code || '');
  const [chapterId, setChapterId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    setTeacher(null);
    go('welcome', {}, { replace: true });
  }, [go]);

  const load = useCallback(async () => {
    if (!session || !code) return;
    setLoading(true);
    setError('');
    try {
      setData(await api(`summary?class=${encodeURIComponent(code)}${chapterId ? `&chapter=${encodeURIComponent(chapterId)}` : ''}`, { token: session.token }));
    } catch (e) {
      if (e.status === 401) return logout();
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [code, chapterId, session, logout]);

  useEffect(() => {
    if (!session) go('teacher-login', {}, { replace: true });
    else load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, chapterId]);
  if (!session) return null;

  const setMode = async (timerMode) => {
    try {
      const r = await api('class-settings', { method: 'PATCH', token: session.token, body: { classCode: code, timerMode } });
      setData((d) => ({ ...d, class: r.class }));
    } catch (e) {
      setError(e.message);
    }
  };

  const maxPaused = data ? Math.max(1, ...data.pages.map((p) => p.paused)) : 1;
  const topPage = data?.pages.reduce((a, b) => (b.paused > a.paused ? b : a), data.pages[0]);
  const denom = Math.max(1, data?.readers || 0);

  return (
    <>
      <header className="teacher-head">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="textbtn" onClick={logout}>Log out</button>
          {data?.class?.isDemo && <span className="chip demo">Simulated demo data</span>}
          <button type="button" className="iconbtn" style={{ color: '#fff' }} aria-label="Refresh" onClick={load} disabled={loading}><Icon name="refresh" /></button>
        </div>
        <h1>Class {data?.class ? `${data.class.grade}${data.class.section}` : code}</h1>
        <span className="sub">{data ? `${data.chapter?.title || 'Chapter'}: ${data.readers} readers${data.class?.isDemo ? '' : ' in the last 14 days'}, code ${code}` : 'Loading…'}</span>
        {session.classes.length > 1 && (
          <div className="tabs" role="group" aria-label="Choose class" style={{ marginTop: 8 }}>
            {session.classes.map((c) => (
              <button key={c.code} type="button" aria-pressed={c.code === code} onClick={() => setCode(c.code)}>
                {c.grade}{c.section}{c.isDemo ? ' (demo)' : ''}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="screen tight">
        {error && <p className="error" role="alert">{error}</p>}
        {data?.chapters && (
          <div className="field">
            <label htmlFor="chapter-pick">Chapter</label>
            <select id="chapter-pick" className="input" value={data.chapter.id} onChange={(e) => setChapterId(e.target.value)}>
              {data.chapters.map((s) => (
                <optgroup key={s.id} label={s.name}>
                  {s.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {data && data.readers === 0 && (
          <section className="panel">
            <h2 style={{ fontSize: 19 }}>No reading in this chapter yet</h2>
            <p style={{ fontSize: 15 }}>Share the class code <b>{code}</b> with your students. Their progress appears here as they read.</p>
          </section>
        )}
        {data && (
          <>
            <section className="stack" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 19 }}>{topPage && topPage.paused > 0 ? `Page ${topPage.number} is where most readers paused` : 'Where readers paused'}</h2>
              <div className="bars">
                {data.pages.map((p) => (
                  <div key={p.pageId} className="bar-row">
                    <span className="muted">Page {p.number}</span>
                    <div className="bar" title={p.title}><i className={p.paused === maxPaused && p.paused > 0 ? 'top' : ''} style={{ width: `${Math.round((p.paused / denom) * 100)}%` }} /></div>
                    <span className="num">{p.paused} paused</span>
                  </div>
                ))}
              </div>
              <span className="tiny muted">Readers who stayed longer than expected. Typical time: {data.pages.map((p) => `p${p.number} ${fmt(p.medianSeconds)}`).join(', ')}.</span>
            </section>

            <section className="card">
              <table className="ttable">
                <thead>
                  <tr><th>Topic</th><th>Quick check</th><th>Practice</th><th>Review</th></tr>
                </thead>
                <tbody>
                  {data.topics.map((t) => (
                    <tr key={t.topicId}>
                      <td>{t.title}</td>
                      <td>{t.checkPct == null ? '–' : `${t.checkPct}%`}</td>
                      <td>{t.practicePct == null ? '–' : `${t.practicePct}%`}</td>
                      <td>{t.reviewPct == null ? '–' : `${t.reviewPct}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <span className="tiny muted">Quick check: right on the first try. Practice: right answers after extra help. Review: the chapter-end questions.</span>
            </section>

            <div className="stats">
              <div className="stat"><b>{data.help.count}</b><span className="small">got extra help</span></div>
              <div className="stat"><b>{data.doubts.total}</b><span className="small">doubts, {data.doubts.reported} reported</span></div>
            </div>

            {data.help.count > 0 && (
              <section className="card">
                <h2 style={{ fontSize: 19 }}>Who got extra help</h2>
                <p style={{ fontSize: 15 }}>{data.help.students.map((s) => `${s.firstName} (${s.rollNo})`).join(', ')}</p>
              </section>
            )}

            {data.doubts.total > 0 && (
              <section className="card">
                <h2 style={{ fontSize: 19 }}>Recent doubts</h2>
                {data.doubts.recent.slice(0, 8).map((d) => (
                  <div key={d.doubtId} className="doubt-item">
                    <span><b>{d.firstName}:</b> {d.question}</span>
                    <span className="small muted">{d.reported ? 'Reported as a wrong answer. Please check: ' : 'Answer: '}{d.answer}</span>
                  </div>
                ))}
              </section>
            )}

            <section className="stack" style={{ gap: 6 }}>
              <span className="small muted">Quick check timing</span>
              <div className="seg" role="group" aria-label="Quick check timing">
                <button type="button" aria-pressed={data.class.timerMode === 'demo'} onClick={() => setMode('demo')}>Demo, {data.class.demoSeconds} seconds</button>
                <button type="button" aria-pressed={data.class.timerMode === 'real'} onClick={() => setMode('real')}>Real, by page length</button>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
