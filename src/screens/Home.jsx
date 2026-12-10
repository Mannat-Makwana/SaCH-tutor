import { useEffect, useState } from 'react';
import { Avatar, Icon, StitchPath, TopBar } from '../components/ui.jsx';
import { content, pages } from '../lib/content.js';
import { api } from '../lib/api.js';
import { getProgress, saveProfile } from '../lib/store.js';

export default function Home({ profile, setProfile, go }) {
  const [progress] = useState(() => getProgress(profile?.studentId));

  // Refresh class settings (e.g. the teacher switched timer mode).
  useEffect(() => {
    if (!profile) return;
    api('student-me', { token: profile.token, timeoutMs: 6000 })
      .then((r) => {
        const next = { ...profile, class: r.class };
        saveProfile(next);
        setProfile(next);
        history.replaceState({ ...history.state, profile: next }, '');
      })
      .catch((e) => {
        if (e.status === 401) go('join', { classCode: profile.class?.code, firstName: profile.firstName, rollNo: profile.rollNo, avatar: profile.avatar, message: 'Please join again to continue.' }, { replace: true });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  const read = pages.map((p) => Boolean(progress.pagesRead[p.id]));
  const readCount = read.filter(Boolean).length;
  const current = Math.min(progress.lastPage || 0, pages.length - 1);

  return (
    <>
      <TopBar title={`Class ${profile.class?.grade}${profile.class?.section}`} onBack={() => go('readers', {}, { replace: true })} right={<button type="button" className="iconbtn" aria-label="My progress" onClick={() => go('progress')}><Icon name="chart" /></button>} />
      <main className="screen">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar id={profile.avatar} size={52} />
          <div>
            <h1>Hello, {profile.firstName}</h1>
            <p className="muted small">{readCount === 0 ? 'Ready to start your chapter?' : readCount === pages.length ? 'You read the whole chapter!' : `You have read ${readCount} of ${pages.length} pages.`}</p>
          </div>
        </div>

        <section className="card" aria-label="Your chapter">
          <span className="chip mitti" style={{ alignSelf: 'flex-start' }}>{content.subject}</span>
          <h2>{content.chapter.title}</h2>
          <StitchPath total={pages.length} current={current} done={read} />
          <p className="small muted">Page {current + 1}: {pages[current].title}</p>
          <button type="button" className="btn primary" onClick={() => go('reader', { page: current })}>
            {readCount === 0 ? 'Start reading' : 'Continue reading'}
          </button>
        </section>

        <button type="button" className="btn" onClick={() => go('doubt', {})}>
          <Icon name="chat" size={20} /> Ask a doubt
        </button>

        <section className="stack" aria-label="Other subjects">
          {['Maths', 'Social Science'].map((s) => (
            <div key={s} className="card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: 0.75 }}>
              <span>{s}</span>
              <span className="chip soft">Coming soon</span>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
