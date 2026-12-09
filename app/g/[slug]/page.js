'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

export default function MemberPage() {
  const { slug } = useParams();
  const api = `/api/g/${slug}/member`;
  const [data, setData] = useState(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [justPicked, setJustPicked] = useState(false);

  const load = () => fetch(api, { cache: 'no-store' }).then((r) => r.json()).then(setData);
  useEffect(() => { load(); }, []);

  async function post(body) {
    setBusy(true); setError('');
    const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const out = await res.json();
    setBusy(false);
    if (out.error) setError(out.error);
    return out;
  }

  async function login(e) {
    e.preventDefault();
    const out = await post({ action: 'login', name, password });
    if (!out.error) { setPassword(''); load(); }
  }

  async function pick() {
    const out = await post({ action: 'pick' });
    if (!out.error) { setJustPicked(true); await load(); }
  }

  async function logout() {
    await post({ action: 'logout' });
    setJustPicked(false); load();
  }

  if (!data) return <p className="muted">Loading…</p>;
  if (data.error && !data.group) return <><h1>Group not found</h1><p className="sub">Check the link you were given.</p></>;

  // Not logged in
  if (!data.me) {
    return (
      <>
        <h1>🎁 {data.group}</h1>
        <p className="sub">Log in with the password your organizer gave you.</p>
        {data.names.length === 0 ? (
          <div className="msg">No members yet. Ask your organizer to add you.</div>
        ) : (
          <form onSubmit={login}>
            <label>Your name</label>
            <select value={name} onChange={(e) => setName(e.target.value)} required>
              <option value="">Choose your name…</option>
              {data.names.map((n) => <option key={n}>{n}</option>)}
            </select>
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <div className="msg err">{error}</div>}
            <button disabled={busy}>Log in</button>
          </form>
        )}
      </>
    );
  }

  return (
    <>
      <div className="row">
        <h1>Hi, {data.me}! 👋</h1>
        <button className="link" onClick={logout}>Log out</button>
      </div>
      <p className="sub">{data.group}</p>
      {error && <div className="msg err">{error}</div>}

      {data.receiver ? (
        <>
          <p style={{ textAlign: 'center' }}>{justPicked ? 'Here is who you got…' : 'You already picked. This is yours to keep secret 🤫'}</p>
          <div className={`reveal ${justPicked ? 'animate' : ''}`}>
            <div className="inner">
              <div className="face back" />
              <div className="face front">
                <div className="muted">Your manito / manita is</div>
                <div className="who">{data.receiver}</div>
              </div>
            </div>
          </div>
          <p className="muted" style={{ textAlign: 'center', marginTop: 16 }}>
            Picked on {new Date(data.pickedAt).toLocaleString()}
          </p>
        </>
      ) : (
        <>
          <p>Pick any card. You only get one pick, so choose wisely! 🎄</p>
          <div className="grid">
            {Array.from({ length: Math.max(data.cardsLeft, 1) }, (_, i) => (
              <button key={i} className="card-back" disabled={busy} onClick={pick} aria-label={`Card ${i + 1}`}>🎁</button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
