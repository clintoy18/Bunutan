'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

export default function AdminPage() {
  const { slug } = useParams();
  const api = `/api/g/${slug}/admin`;
  const [data, setData] = useState(null);
  const [password, setPassword] = useState('');
  const [lines, setLines] = useState('');
  const [defaultPassword, setDefaultPassword] = useState('');
  const [created, setCreated] = useState(null);
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);

  const load = () => fetch(api, { cache: 'no-store' }).then((r) => r.json()).then(setData);
  useEffect(() => { load(); setLink(`${window.location.origin}/g/${slug}`); }, []);

  async function post(body) {
    setBusy(true); setError('');
    const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const out = await res.json();
    setBusy(false);
    if (out.error) { setError(out.error); return null; }
    if (out.members) setData(out);
    if (out.created) setCreated(out.created);
    return out;
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  if (!data) return <p className="muted">Loading…</p>;
  if (!data.group) return <><h1>Group not found</h1><p className="lead">Check the link.</p></>;

  if (data.needLogin) {
    return (
      <>
        <h1>{data.group}</h1>
        <p className="lead">Enter the organizer password to manage this group.</p>
        <form className="sheet" onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'login', password })) load(); }}>
          <div className="field">
            <label htmlFor="apw">Organizer password</label>
            <input id="apw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <button className="btn block" disabled={busy}>Log in</button>
        </form>
      </>
    );
  }

  const total = data.members.length;
  const picked = data.members.filter((m) => m.picked).length;
  const allPicked = total > 0 && picked === total;

  return (
    <>
      <div className="row">
        <p className="muted" style={{ margin: 0 }}>Organizer</p>
        <button className="textlink" onClick={async () => { await post({ action: 'logout' }); load(); }}>Log out</button>
      </div>
      <h1 style={{ marginTop: 24 }}>{data.group}</h1>
      <p className="lead">You can see who has picked, but not who got whom.</p>

      <div className="share">
        <span title={link}>{link}</span>
        <button className="btn small" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      </div>
      <p className="muted" style={{ marginTop: 8 }}>Send this link to everyone in the group.</p>

      {error && <div className="notice error" role="alert">{error}</div>}

      {created && (
        <div className="sheet section">
          <h2>Passwords to send</h2>
          <p className="muted">These are shown only once. Send each person theirs.</p>
          <ul className="creds">
            {created.map((c) => (
              <li key={c.name}><span>{c.name}</span>{c.error ? <span className="muted">{c.error}</span> : <code>{c.password}</code>}</li>
            ))}
          </ul>
          <button className="btn ghost small" onClick={() => setCreated(null)}>Hide passwords</button>
        </div>
      )}

      <section className="section">
        <div className="row">
          <h2>People</h2>
          <span className="muted">{picked} of {total} picked</span>
        </div>
        <div className="progress" aria-hidden="true"><div style={{ width: total ? `${(picked / total) * 100}%` : 0 }} /></div>
        {total === 0 ? (
          <p className="muted" style={{ marginTop: 16 }}>No one yet. Add people below.</p>
        ) : (
          <ul className="people">
            {data.members.map((m) => (
              <li key={m.id}>
                <span className={`dot ${m.picked ? 'done' : ''}`} aria-hidden="true" />
                <span className="who">{m.name}</span>
                <span className="status">{m.picked ? 'Picked' : 'Waiting'}</span>
                <button className="textlink" disabled={busy} onClick={() => post({ action: 'resetPassword', id: m.id })}>New password</button>
                {m.canRemove && (
                  <button className="textlink" disabled={busy} onClick={() => post({ action: 'remove', id: m.id })}>Remove</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sheet section">
        <h2>Add people</h2>
        <p className="muted">
          One name per line. To give someone their own password, add it after a comma.
          {data.started && ' Picking has started, but people you add now can still pick. Nobody\'s pick changes.'}
        </p>
        <div className="field">
          <label htmlFor="lines" className="sr-only">Names</label>
          <textarea id="lines" value={lines} onChange={(e) => setLines(e.target.value)} placeholder={'Juan, juan123\nMaria\nPedro'} />
        </div>
        <div className="field">
          <label htmlFor="dpw">Password for everyone else</label>
          <input id="dpw" value={defaultPassword} onChange={(e) => setDefaultPassword(e.target.value)} placeholder="Leave empty to make one for each person" />
        </div>
        <button className="btn block" disabled={busy || !lines.trim()}
          onClick={async () => { if (await post({ action: 'add', lines, defaultPassword })) setLines(''); }}>
          Add people
        </button>
        {data.started && allPicked && (
          <p className="hint muted" style={{ marginTop: 12, marginBottom: 0 }}>Everyone has picked, so add at least two people at once. They'll draw each other.</p>
        )}
      </section>

      {data.started && (
        <section className="sheet section">
          <h2>Start over</h2>
          <p className="muted">Clears every pick so everyone draws again. Use this only if something went wrong.</p>
          <div className="field">
            <label htmlFor="confirm">Type RESET to confirm</label>
            <input id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </div>
          <button className="btn red" disabled={busy || confirm !== 'RESET'}
            onClick={async () => { if (await post({ action: 'resetPicks', confirm })) setConfirm(''); }}>
            Clear all picks
          </button>
        </section>
      )}
    </>
  );
}
