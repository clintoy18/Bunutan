'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Parol from '@/components/Parol';
import { MyWishlist, TheirWishlist } from '@/components/Wishlist';

const PER_LINE = 5;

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
    if (!name) return setError('Choose your name first.');
    const out = await post({ action: 'login', name, password });
    if (!out.error) { setPassword(''); load(); }
  }

  async function pick() {
    const out = await post({ action: 'pick' });
    if (!out.error) { setJustPicked(true); await load(); }
  }

  async function logout() {
    await post({ action: 'logout' });
    setJustPicked(false); setName(''); load();
  }

  if (!data) return <p className="muted">Loading…</p>;
  if (!data.group) {
    return <><h1>Group not found</h1><p className="lead">Check the link your organizer sent you.</p></>;
  }

  // ---- Logged out ----
  if (!data.me) {
    return (
      <>
        <h1>{data.group}</h1>
        <p className="lead">Choose your name and enter the password your organizer gave you.</p>
        {data.names.length === 0 ? (
          <div className="notice">Nobody has been added yet. Ask your organizer to add you.</div>
        ) : (
          <form className="sheet" onSubmit={login}>
            <div className="field">
              <label id="names-label">Your name</label>
              <div className="chips" role="group" aria-labelledby="names-label">
                {data.names.map((n) => (
                  <button type="button" key={n} className="chip" aria-pressed={name === n} onClick={() => setName(n)}>{n}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="pw">Password</label>
              <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </div>
            {error && <div className="notice error" role="alert">{error}</div>}
            <button className="btn block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            <p className="privacy" style={{ marginBottom: 0 }}>Logging in records the time and your approximate city, based on your network.</p>
          </form>
        )}
      </>
    );
  }

  // ---- Already picked ----
  if (data.receiver) {
    return (
      <>
        <div className="row">
          <p className="muted" style={{ margin: 0 }}>{data.group}</p>
          <button className="textlink" onClick={logout}>Log out</button>
        </div>
        <h1 className="center" style={{ marginTop: 24 }}>{justPicked ? 'You got…' : 'Your manito / manita'}</h1>
        <div className={`reveal ${justPicked ? 'animate' : ''}`}>
          <div className="reveal-inner">
            <div className="face back"><Parol /></div>
            <div className="face front">
              <span className="to">To</span>
              <span className="name">{data.receiver}</span>
              <span className="from">From {data.me}</span>
            </div>
          </div>
        </div>
        <p className="muted center" style={{ marginTop: 28 }}>
          Keep it secret. You can come back anytime to see it again.
        </p>
        <TheirWishlist name={data.receiver} text={data.receiverWishlist} updatedAt={data.receiverWishlistAt} late={justPicked} />
        <MyWishlist api={api} initial={data.myWishlist} />
      </>
    );
  }

  // ---- Pick a tag ----
  const count = Math.max(data.cardsLeft, 1);
  const lines = [];
  for (let i = 0; i < count; i += PER_LINE) lines.push(Array.from({ length: Math.min(PER_LINE, count - i) }, (_, j) => i + j));

  return (
    <>
      <div className="row">
        <p className="muted" style={{ margin: 0 }}>{data.group}</p>
        <button className="textlink" onClick={logout}>Log out</button>
      </div>
      <h1 style={{ marginTop: 24 }}>Hi {data.me}, pick a tag.</h1>
      <p className="lead">One of these has your manito or manita. You only get one pick.</p>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="lines" style={{ marginTop: 44 }}>
        {lines.map((line, li) => (
          <div className="line" key={li}>
            {line.map((i) => (
              <button key={i} className="tag" disabled={busy} onClick={pick} aria-label={`Open tag ${i + 1}`}>
                <span className="tag-body"><Parol /></span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <MyWishlist api={api} initial={data.myWishlist} />
    </>
  );
}
