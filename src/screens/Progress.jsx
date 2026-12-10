import { useEffect } from 'react';
import { Avatar, StitchPath, TopBar } from '../components/ui.jsx';
import { content, pages } from '../lib/content.js';
import { getProgress } from '../lib/store.js';

const LABEL = { got: ['Got it', 'leaf'], practising: ['Still practising', 'haldi'] };

export default function Progress({ profile, params, go }) {
  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;
  const p = getProgress(profile.studentId);
  const read = pages.map((pg) => Boolean(p.pagesRead[pg.id]));
  const readCount = read.filter(Boolean).length;

  return (
    <>
      <TopBar title="My progress" onBack={() => go('home', {}, { replace: true })} />
      <main className="screen">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar id={profile.avatar} size={52} />
          <h1>{params.finished ? `You finished the chapter, ${profile.firstName}!` : `${profile.firstName}'s reading`}</h1>
        </div>
        <section className="card">
          <h2 style={{ fontSize: 19 }}>{content.chapter.title}</h2>
          <StitchPath total={pages.length} current={-1} done={read} />
          <p className="small muted">{readCount} of {pages.length} pages read</p>
        </section>
        <section className="card" aria-label="Topics">
          <h2 style={{ fontSize: 19 }}>Topics</h2>
          {content.topics.map((t) => {
            const [label, tone] = LABEL[p.topics[t.id]] || ['Not tried yet', 'soft'];
            return (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 8, borderTop: '1px solid var(--soft)' }}>
                <span>{t.title}</span>
                <span className={`chip ${tone}`}>{label}</span>
              </div>
            );
          })}
        </section>
        <div className="stats">
          <div className="stat"><b>{Object.values(p.topics).filter((v) => v === 'got').length}</b><span className="small">topics you got</span></div>
          <div className="stat"><b>{p.doubts || 0}</b><span className="small">doubts asked</span></div>
        </div>
        <button type="button" className="btn primary" onClick={() => go('home', {}, { replace: true })}>Back to home</button>
      </main>
    </>
  );
}
