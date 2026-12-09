'use client';
import { useEffect, useMemo, useState } from 'react';

const when = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Never');

export default function SuperAdmin() {
  const [data, setData] = useState(null);
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => fetch('/api/super', { cache: 'no-store' }).then((r) => r.json()).then(setData);
  useEffect(() => { load(); }, []);

  async function post(body) {
    setBusy(true); setError('');
    const res = await fetch('/api/super', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const out = await res.json();
    setBusy(false);
    if (out.error) { setError(out.error); return null; }
    if (out.groups) setData(out);
    return out;
  }

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data?.groups || !q) return data?.groups ?? [];
    return data.groups.filter((g) =>
      g.name.toLowerCase().includes(q) || g.slug.includes(q) || g.createdFrom.toLowerCase().includes(q) ||
      g.members.some((m) => m.name.toLowerCase().includes(q) || (m.lastLocation || '').toLowerCase().includes(q)));
  }, [data, query]);

  if (!data) return <p className="muted">Loading…</p>;
  if (data.disabled) {
    return <><h1>Not set up</h1><p className="lead">Add a SUPER_ADMIN_PASSWORD environment variable in Vercel, then redeploy.</p></>;
  }
  if (data.needLogin) {
    return (
      <>
        <h1>Super admin</h1>
        <p className="lead">Every group and person using Bunutan.</p>
        <form className="sheet" onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'login', password })) load(); }}>
          <div className="field">
            <label htmlFor="spw">Password</label>
            <input id="spw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <button className="btn block" disabled={busy}>Log in</button>
        </form>
      </>
    );
  }

  const t = data.totals;
  return (
    <div className="wide">
      <div className="row">
        <p className="muted" style={{ margin: 0 }}>Super admin</p>
        <button className="textlink" onClick={async () => { await post({ action: 'logout' }); load(); }}>Log out</button>
      </div>
      <h1 style={{ marginTop: 24 }}>Everyone using Bunutan</h1>
      <p className="lead">Locations are approximate, based on the visitor's network. Pairings are never shown here.</p>

      <dl className="stats">
        <div><dt>Groups</dt><dd>{t.groups}</dd></div>
        <div><dt>People</dt><dd>{t.people}</dd></div>
        <div><dt>Picked</dt><dd>{t.picked}</dd></div>
        <div><dt>Logins</dt><dd>{t.logins}</dd></div>
      </dl>

      {data.places.length > 0 && (
        <section className="section">
          <h2>Where people are</h2>
          <ul className="places">
            {data.places.map((p) => {
              const max = data.places[0].count;
              return (
                <li key={p.place}>
                  <span>{p.place}</span>
                  <span className="bar"><i style={{ width: `${(p.count / max) * 100}%` }} /></span>
                  <span className="muted">{p.count}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="section">
        <div className="row">
          <h2>Groups</h2>
          <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search groups, people or places" aria-label="Search" />
        </div>
        {error && <div className="notice error" role="alert">{error}</div>}
        {groups.length === 0 && <p className="muted" style={{ marginTop: 16 }}>{query ? 'No matches.' : 'No groups yet.'}</p>}
        <div className="group-list">
          {groups.map((g) => {
            const picked = g.members.filter((m) => m.picked).length;
            return (
              <details key={g.slug} className="group">
                <summary>
                  <span className="gname">{g.name}</span>
                  <span className="muted">{g.members.length} people, {picked} picked</span>
                  <span className="muted gwhere">{g.createdFrom}</span>
                </summary>
                <div className="gbody">
                  <p className="muted">
                    Created {when(g.createdAt)} from {g.createdFrom}. Last activity {when(g.lastActivityAt)}.{' '}
                    <a href={`/g/${g.slug}`} target="_blank" rel="noreferrer">Open member page</a>
                  </p>
                  {g.members.length === 0 ? <p className="muted">No people added.</p> : (
                    <div className="table-wrap">
                      <table className="members">
                        <thead><tr><th>Name</th><th>Status</th><th>Last login</th><th>From</th><th>Logins</th></tr></thead>
                        <tbody>
                          {g.members.map((m) => (
                            <tr key={m.name}>
                              <td>{m.name}</td>
                              <td>{m.picked ? <span className="pill done">Picked {when(m.pickedAt)}</span> : <span className="pill">Waiting</span>}</td>
                              <td>{when(m.lastLoginAt)}</td>
                              <td>{m.lastLocation || '—'}</td>
                              <td>{m.loginCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <button className="textlink danger" disabled={busy}
                    onClick={() => { if (window.confirm(`Delete "${g.name}" and all its picks? This can't be undone.`)) post({ action: 'deleteGroup', slug: g.slug }); }}>
                    Delete group
                  </button>
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </div>
  );
}
