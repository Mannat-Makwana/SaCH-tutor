import { useEffect, useState } from 'react';
import { getProfiles } from '../lib/store.js';

export default function Welcome({ go }) {
  const [installEvt, setInstallEvt] = useState(null);
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const student = () => go(getProfiles().length ? 'readers' : 'join');
  const install = async () => {
    installEvt.prompt();
    await installEvt.userChoice.catch(() => null);
    setInstallEvt(null);
  };

  return (
    <>
      <div className="hero">
        <svg viewBox="0 0 360 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M-10 70 C 90 40, 150 140, 250 110 S 390 60, 370 170 C 350 260, 200 230, 140 300 S 120 420, 230 445" fill="none" stroke="#E8A317" strokeWidth="4" strokeLinecap="round" strokeDasharray="14 10" />
          <circle cx="250" cy="110" r="9" fill="#E8A317" />
          <circle cx="140" cy="300" r="9" fill="#E8A317" />
          <circle cx="250" cy="110" r="18" fill="none" stroke="#E8A317" strokeOpacity="0.35" strokeWidth="2" />
        </svg>
        <h1 className="wordmark" style={{ fontSize: 'inherit', fontWeight: 'inherit' }}>
          <b>SaCh</b>
          <span>Samjho-Chottu</span>
        </h1>
      </div>
      <main className="screen" style={{ justifyContent: 'space-between' }}>
        <p style={{ fontSize: 19, lineHeight: 1.5, maxWidth: 320 }}>Read your chapter at your own pace. If a page feels hard, Chottu helps.</p>
        <div className="stack">
          <button type="button" className="btn primary big" onClick={student}>
            I'm a student
          </button>
          <button type="button" className="btn" onClick={() => go('teacher-login')}>
            I'm a teacher
          </button>
          {installEvt && (
            <button type="button" className="btn pill haldi" onClick={install}>
              Install the SaCh app on this phone
            </button>
          )}
          <p className="tiny muted">No email or phone number needed.</p>
        </div>
      </main>
    </>
  );
}
