import { useEffect, useState } from 'react';
import { Icon, StitchPath, TopBar } from '../components/ui.jsx';
import { SUBJECT_ICON, chapterStats, subjects } from '../lib/content.js';
import { getProgress, lastPageIn } from '../lib/store.js';

export default function Subject({ profile, params, go }) {
  const [progress] = useState(() => getProgress(profile?.studentId));
  const subject = subjects.find((s) => s.id === params.subject) || subjects[0];

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  return (
    <>
      <TopBar title={subject.name} onBack={() => go('home', {}, { replace: true })} />
      <main className="screen tight">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`subject-icon ${subject.id} big`}><Icon name={SUBJECT_ICON[subject.id]} size={28} /></span>
          <h1>{subject.name}</h1>
        </div>
        <p className="muted small">Pick a chapter. Read at your own pace. Chottu is here if a page feels hard.</p>
        {subject.chapters.map((c) => {
          const st = chapterStats(c, progress);
          const page = Math.min(lastPageIn(progress, c.id), st.total - 1);
          const status = st.finished ? 'Finished' : st.readCount ? `${st.readCount} of ${st.total} pages read` : 'Not started';
          return (
            <button key={c.id} type="button" className="chapter-row" onClick={() => go('reader', { chapter: c.id, page: st.finished ? 0 : page })} aria-label={`Chapter ${c.number}, ${c.chapter.title}. ${status}`}>
              <span className="chapter-num" aria-hidden="true">{st.finished ? <Icon name="check" size={20} /> : c.number}</span>
              <span className="chapter-text">
                <b>{c.chapter.title}</b>
                <StitchPath total={st.total} current={-1} done={st.read} />
                <span className={`chip ${st.finished ? 'leaf' : st.readCount ? 'haldi' : 'soft'}`} style={{ alignSelf: 'flex-start' }}>{status}</span>
              </span>
            </button>
          );
        })}
      </main>
    </>
  );
}
