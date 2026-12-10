import { useCallback, useEffect, useState } from 'react';
import { Icon } from './components/ui.jsx';
import { flushAll, oldestUnsentMs } from './lib/store.js';
import Welcome from './screens/Welcome.jsx';
import Readers from './screens/Readers.jsx';
import Join from './screens/Join.jsx';
import Home from './screens/Home.jsx';
import Reader from './screens/Reader.jsx';
import Check from './screens/Check.jsx';
import Help from './screens/Help.jsx';
import Doubt from './screens/Doubt.jsx';
import Progress from './screens/Progress.jsx';
import Subject from './screens/Subject.jsx';
import Review from './screens/Review.jsx';
import TeacherLogin from './screens/TeacherLogin.jsx';
import Teacher from './screens/Teacher.jsx';

const SCREENS = { welcome: Welcome, readers: Readers, join: Join, home: Home, reader: Reader, check: Check, help: Help, doubt: Doubt, progress: Progress, subject: Subject, review: Review, 'teacher-login': TeacherLogin, teacher: Teacher };

function useWeakSignal() {
  const [weak, setWeak] = useState(false);
  useEffect(() => {
    const tick = () => setWeak(!navigator.onLine || oldestUnsentMs() > 30000);
    const flush = () => flushAll().finally(tick);
    const id = setInterval(flush, 10000);
    const onHide = () => document.visibilityState === 'hidden' && flushAll();
    window.addEventListener('online', flush);
    window.addEventListener('offline', tick);
    document.addEventListener('visibilitychange', onHide);
    flush();
    return () => {
      clearInterval(id);
      window.removeEventListener('online', flush);
      window.removeEventListener('offline', tick);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
  return weak;
}

export default function App() {
  const [view, setView] = useState(() => history.state?.view || { name: 'welcome', params: {} });
  const [profile, setProfile] = useState(() => history.state?.profile || null);
  const weak = useWeakSignal();

  useEffect(() => {
    if (!history.state) history.replaceState({ view, profile, trail: [] }, '');
    const onPop = (e) => {
      if (e.state?.view) {
        setView(e.state.view);
        setProfile(e.state.profile || null);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback(
    (name, params = {}, opts = {}) => {
      const next = { name, params };
      const p = opts.profile !== undefined ? opts.profile : profile;
      const trail = history.state?.trail || [];
      // Going to a screen that is already behind us: step back to it instead of
      // adding a copy, so the back button never loops (e.g. Home <-> Readers).
      const key = JSON.stringify(next);
      const sameReader = (t) => opts.profile === undefined || (t.profile?.studentId || null) === (opts.profile?.studentId || null);
      let at = -1;
      for (let i = trail.length - 1; i >= 0 && at < 0; i--) {
        if (JSON.stringify(trail[i].view) === key && sameReader(trail[i])) at = i;
      }
      if (at >= 0) {
        history.go(at - trail.length);
        return;
      }
      if (opts.replace) history.replaceState({ view: next, profile: p, trail }, '');
      else history.pushState({ view: next, profile: p, trail: [...trail, { view, profile }] }, '');
      setView(next);
      setProfile(p);
      window.scrollTo(0, 0);
    },
    [profile, view]
  );
  const back = useCallback(() => history.back(), []);

  const Screen = SCREENS[view.name] || Welcome;
  return (
    <div className="app">
      {weak && (
        <div className="banner" role="status">
          <Icon name="wifi" size={18} /> Weak signal. Your progress is saved on this phone.
        </div>
      )}
      <Screen key={`${view.name}-${JSON.stringify(view.params)}`} params={view.params} profile={profile} setProfile={setProfile} go={go} back={back} />
    </div>
  );
}
