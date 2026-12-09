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

  if (!data) return <p className="muted">Loading…</p>;
  if (data.error && !data.group) return <><h1>Group not found</h1><p className="sub">Check the link.</p></>;

  if (data.needLogin) {
    return (
      <>
        <h1>Organizer login</h1>
        <p className="sub">{data.group}</p>
        <form onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'login', password })) load(); }}>
          <label>Organizer password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="msg err">{error}</div>}
          <button disabled={busy}>Log in</button>
        </form>
      </>
    );
  }

  const pickedCount = data.members.filter((m) => m.picked).length;

  return (
    <>
      <div className="row">
        <h1>{data.group}</h1>
        <button className="link" onClick={async () => { await post({ action: 'logout' }); load(); }}>Log out</button>
      </div>
      <p className="sub">Organizer page. You can see who has picked, but not who got whom.</p>

      <div className="msg">
        <strong>Link for members:</strong><br />
        <code>{link}</code>{' '}
        <button className="small" onClick={() => navigator.clipboard.writeText(link)}>Copy</button>
      </div>

      {error && <div className="msg err">{error}</div>}

      {created && (
        <div className="msg">
          <strong>Send these to each person. They're only shown once:</strong>
          <table><tbody>
            {created.map((c) => (
              <tr key={c.name}><td>{c.name}</td><td>{c.error ? <span className="muted">{c.error}</span> : <code>{c.password}</code>}</td></tr>
            ))}
          </tbody></table>
          <button className="small secondary" style={{ marginTop: 10 }} onClick={() => setCreated(null)}>Done, hide this</button>
        </div>
      )}

      <h2>Members ({pickedCount}/{data.members.length} picked)</h2>
      {data.members.length === 0 ? <p className="muted">No members yet. Add them below.</p> : (
        <table>
          <tbody>
            {data.members.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{m.picked ? <span className="tag done">Picked ✓</span> : <span className="tag">Not yet</span>}</td>
                <td style={{ textAlign: 'right' }}>
                  <button className="small secondary" disabled={busy} onClick={() => post({ action: 'resetPassword', id: m.id })}>New password</button>
                  {!data.started && <button className="small" disabled={busy} onClick={() => post({ action: 'remove', id: m.id })}>Remove</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!data.started ? (
        <>
          <h2>Add members</h2>
          <p className="muted">One per line. Add a password after a comma, like <code>Juan, juan123</code>. Lines without one get the default password below, or a random one if that's empty.</p>
          <textarea value={lines} onChange={(e) => setLines(e.target.value)} placeholder={'Juan, juan123\nMaria\nPedro'} />
          <label>Default password (optional)</label>
          <input value={defaultPassword} onChange={(e) => setDefaultPassword(e.target.value)} placeholder="e.g. merryxmas" />
          <button disabled={busy || !lines.trim()} onClick={async () => { if (await post({ action: 'add', lines, defaultPassword })) setLines(''); }}>
            Add members
          </button>
          <p className="muted">Add everyone before sharing the link. Once someone picks, the list is locked.</p>
        </>
      ) : (
        <>
          <h2>Start over</h2>
          <p className="muted">The list is locked because picking has started. Resetting clears every pick so you can change members and everyone picks again.</p>
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type RESET to confirm" />
          <button className="secondary" disabled={busy || confirm !== 'RESET'} onClick={async () => { if (await post({ action: 'resetPicks', confirm })) setConfirm(''); }}>
            Reset all picks
          </button>
        </>
      )}
    </>
  );
}
