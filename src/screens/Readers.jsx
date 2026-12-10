import { useState } from 'react';
import { Avatar, Icon, TopBar } from '../components/ui.jsx';
import { getProfiles, removeProfile } from '../lib/store.js';

export default function Readers({ go, back }) {
  const [profiles, setProfiles] = useState(getProfiles);
  const [editing, setEditing] = useState(false);

  const open = (p) => go('home', {}, { profile: p });
  const remove = (p) => {
    removeProfile(p.studentId);
    const left = getProfiles();
    setProfiles(left);
    if (!left.length) setEditing(false);
  };

  return (
    <>
      <TopBar onBack={back} title="" right={profiles.length > 0 && <button type="button" className="btn link" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</button>} />
      <main className="screen">
        <h1 style={{ fontSize: 32 }}>Who's reading today?</h1>
        <div className="readers">
          {profiles.map((p) => (
            <button key={p.studentId} type="button" className="reader-tile" onClick={() => (editing ? remove(p) : open(p))} aria-label={editing ? `Remove ${p.firstName} from this phone` : `Read as ${p.firstName}`}>
              <Avatar id={p.avatar} size={56} />
              <b>{p.firstName}</b>
              <span className="tiny muted">{editing ? 'Tap to remove' : `Roll ${p.rollNo}`}</span>
            </button>
          ))}
          {!editing && (
            <button type="button" className="reader-tile new" onClick={() => go('join')}>
              <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="30" fill="#fff" stroke="#C9CFEA" strokeWidth="2" />
                <g transform="translate(20 20)" color="#27358C"><Icon name="plus" size={24} /></g>
              </svg>
              <b>New reader</b>
              <span className="tiny muted">Join with a class code</span>
            </button>
          )}
        </div>
        <section className="panel" style={{ marginTop: 'auto' }}>
          <h2 style={{ fontSize: 19 }}>What SaCh saves about you</h2>
          <p style={{ fontSize: 15 }}>Your first name, roll number, class code, chosen picture and optional PIN.</p>
          <p style={{ fontSize: 15 }}>How long you spend on each page, your answers to the questions and the doubts you ask.</p>
          <p style={{ fontSize: 15 }}>Only your class teacher sees your progress.</p>
        </section>
      </main>
    </>
  );
}
