import { useEffect } from 'react';
import { Avatar, TopBar } from '../components/ui.jsx';
import { chapterStats, subjects } from '../lib/content.js';
import { getProgress } from '../lib/store.js';

const LABEL = { got: ['Got it', 'leaf'], practising: ['Still practising', 'haldi'] };

export default function Progress({ profile, go }) {
  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;
  const p = getProgress(profile.studentId);
  const all = subjects.flatMap((s) => s.chapters);
  const finished = all.filter((c) => chapterStats(c, p).finished).length;
  const got = Object.values(p.topics).filter((v) => v === 'got').length;
  const begun = subjects.map((s) => ({ ...s, chapters: s.chapters.filter((c) => chapterStats(c, p).readCount > 0) })).filter((s) => s.chapters.length);

  return (
    <>
      <TopBar title="My progress" onBack={() => go('home', {}, { replace: true })} />
      <main className="screen">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar id={profile.avatar} size={52} />
          <h1>{profile.firstName}'s reading</h1>
        </div>
        <div className="stats">
          <div className="stat"><b>{finished}</b><span className="small">chapters finished</span></div>
          <div className="stat"><b>{got}</b><span className="small">topics you got</span></div>
        </div>
        {begun.length === 0 && (
          <section className="panel">
            <h2 style={{ fontSize: 19 }}>Nothing yet</h2>
            <p style={{ fontSize: 15 }}>Open any chapter. Your reading will show here.</p>
          </section>
        )}
        {begun.map((s) => (
          <section key={s.id} className="stack" style={{ gap: 10 }} aria-label={s.name}>
            <h2 style={{ fontSize: 19 }}>{s.name}</h2>
            {s.chapters.map((c) => {
              const st = chapterStats(c, p);
              const review = p.reviews?.[c.id];
              return (
                <section key={c.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                    <h3 style={{ fontSize: 17 }}>{c.chapter.title}</h3>
                    <span className="small muted" style={{ whiteSpace: 'nowrap' }}>{st.readCount} of {st.total} pages</span>
                  </div>
                  {review && <span className="small muted">Chapter review: {review.score} of {review.total}</span>}
                  {c.topics.map((t) => {
                    const [label, tone] = LABEL[p.topics[t.id]] || ['Not tried yet', 'soft'];
                    return (
                      <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 8, borderTop: '1px solid var(--soft)' }}>
                        <span>{t.title}</span>
                        <span className={`chip ${tone}`}>{label}</span>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </section>
        ))}
        <div className="stats">
          <div className="stat"><b>{p.doubts || 0}</b><span className="small">doubts asked</span></div>
          <div className="stat"><b>{all.length}</b><span className="small">chapters to explore</span></div>
        </div>
        <button type="button" className="btn primary" onClick={() => go('home', {}, { replace: true })}>Back to home</button>
      </main>
    </>
  );
}
