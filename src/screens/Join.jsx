import { useState } from 'react';
import { AVATARS, Avatar, TopBar } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { saveProfile } from '../lib/store.js';

export default function Join({ go, back, params }) {
  const [form, setForm] = useState({ classCode: params.classCode || '', firstName: params.firstName || '', rollNo: params.rollNo || '', pin: '', avatar: params.avatar || 'leaf' });
  const [usePin, setUsePin] = useState(Boolean(params.needPin));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.message || '');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api('student-login', { method: 'POST', body: { ...form, classCode: form.classCode.trim().toUpperCase(), pin: usePin ? form.pin : '' } });
      const profile = { studentId: r.student.id, token: r.token, firstName: r.student.firstName, rollNo: r.student.rollNo, avatar: r.student.avatar, class: r.class };
      saveProfile(profile);
      go('home', {}, { profile, replace: true });
    } catch (err) {
      if (err.code === 'pin_required') setUsePin(true);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar onBack={back} title="Join your class" />
      <form className="screen" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="code">Class code</label>
          <input id="code" className="input" value={form.classCode} onChange={set('classCode')} placeholder="7A-4821" autoCapitalize="characters" autoComplete="off" inputMode="text" maxLength={8} required />
          <span className="hint">Your teacher gives you this code.</span>
        </div>
        <div className="row">
          <div className="field" style={{ flex: 2 }}>
            <label htmlFor="name">First name</label>
            <input id="name" className="input" value={form.firstName} onChange={set('firstName')} autoComplete="given-name" maxLength={30} required />
          </div>
          <div className="field">
            <label htmlFor="roll">Roll no.</label>
            <input id="roll" className="input" value={form.rollNo} onChange={set('rollNo')} inputMode="numeric" maxLength={6} required />
          </div>
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>Pick your picture</legend>
          <div className="avatars">
            {AVATARS.map((a) => (
              <button key={a.id} type="button" className="avatar-pick" aria-pressed={form.avatar === a.id} onClick={() => setForm({ ...form, avatar: a.id })}>
                <Avatar id={a.id} size={44} />
                {a.label}
              </button>
            ))}
          </div>
        </fieldset>
        {usePin ? (
          <div className="field">
            <label htmlFor="pin">4-number PIN</label>
            <input id="pin" className="input" value={form.pin} onChange={set('pin')} inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="off" type="password" />
            <span className="hint">So nobody else on this phone can open your reading.</span>
          </div>
        ) : (
          <button type="button" className="btn link" onClick={() => setUsePin(true)}>Add a PIN (optional)</button>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn primary big" disabled={busy} style={{ marginTop: 'auto' }}>
          {busy ? 'Joining…' : 'Start reading'}
        </button>
      </form>
    </>
  );
}
