import { useEffect, useState } from 'react';
import { Avatar, Icon, StitchPath, TopBar } from '../components/ui.jsx';
import { SUBJECT_ICON, chapterOr, chapterStats, subjects } from '../lib/content.js';
import { api } from '../lib/api.js';
import { getProgress, lastChapterOf, lastPageIn, saveProfile } from '../lib/store.js';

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

  const lastId = lastChapterOf(progress);
  const last = chapterOr(lastId);
  // Finished the last chapter? Offer the next unfinished one in the same subject.
  const upNext = chapterStats(last, progress).finished
    ? subjects.find((s) => s.id === last.subjectId).chapters.find((c) => !chapterStats(c, progress).finished)
    : null;
  const chapter = upNext || last;
  const st = chapterStats(chapter, progress);
  const current = Math.min(lastPageIn(progress, chapter.id), st.total - 1);
  const started = Boolean(lastId);

  return (
    <>
      <TopBar title={`Class ${profile.class?.grade}${profile.class?.section}`} onBack={() => go('readers', {}, { replace: true })} right={<button type="button" className="iconbtn" aria-label="My progress" onClick={() => go('progress')}><Icon name="chart" /></button>} />
      <main className="screen">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar id={profile.avatar} size={52} />
          <div>
            <h1>Hello, {profile.firstName}</h1>
            <p className="muted small">{started ? 'Pick up where you left off.' : 'Ready to start reading?'}</p>
          </div>
        </div>

        <section className="card" aria-label={upNext ? 'Up next' : started ? 'Continue reading' : 'Start here'}>
          <span className="chip mitti" style={{ alignSelf: 'flex-start' }}>{upNext ? 'Up next: ' : ''}{chapter.subjectName}, chapter {chapter.number}</span>
          <h2>{chapter.chapter.title}</h2>
          <StitchPath total={st.total} current={current} done={st.read} />
          <p className="small muted">Page {current + 1}: {chapter.chapter.pages[current].title}</p>
          <button type="button" className="btn primary" onClick={() => go('reader', { chapter: chapter.id, page: current })}>
            {st.readCount === 0 ? 'Start reading' : 'Continue reading'}
          </button>
        </section>

        <section className="stack" aria-label="Subjects" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 19 }}>Your subjects</h2>
          {subjects.map((s) => {
            const done = s.chapters.filter((c) => chapterStats(c, progress).finished).length;
            const begun = s.chapters.filter((c) => chapterStats(c, progress).readCount > 0).length;
            return (
              <button key={s.id} type="button" className="subject-row" onClick={() => go('subject', { subject: s.id })}>
                <span className={`subject-icon ${s.id}`}><Icon name={SUBJECT_ICON[s.id]} size={24} /></span>
                <span className="subject-text">
                  <b>{s.name}</b>
                  <span className="small muted">{s.chapters.length} chapters{begun ? `, ${done} finished` : ''}</span>
                </span>
                <Icon name="next" size={20} />
              </button>
            );
          })}
        </section>

        <button type="button" className="btn" onClick={() => go('doubt', { chapter: chapter.id })}>
          <Icon name="chat" size={20} /> Ask a doubt about this chapter
        </button>
      </main>
    </>
  );
}
