import { useEffect, useState } from 'react';
import { TopBar } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { getTeacher, setTeacher } from '../lib/store.js';

export default function TeacherLogin({ go, back }) {
  const existing = getTeacher();
  const [form, setForm] = useState({ username: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (existing) go('teacher', {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (existing) return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('teacher-login', { method: 'POST', body: form });
      setTeacher(r);
      go('teacher', {}, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar title="Teacher login" onBack={back} />
      <form className="screen" onSubmit={submit}>
        <h1>Your class summary</h1>
        <p className="muted small">See where readers paused, how quick checks went, and who got help.</p>
        <div className="field">
          <label htmlFor="u">Username</label>
          <input id="u" className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoCapitalize="none" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="p">Password</label>
          <input id="p" className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn primary big" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="tiny muted">Demo account for judges: demo.teacher / sach-demo-2026</p>
      </form>
    </>
  );
}
