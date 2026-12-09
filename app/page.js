'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function create(e) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/groups', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password }),
    });
    const data = await res.json();
    if (data.error) { setBusy(false); return setError(data.error); }
    router.push(`/g/${data.slug}/admin`);
  }

  return (
    <>
      <h1>Draw names.<br />Keep the secret.</h1>
      <p className="lead">
        Make a group for your office, barkada or family. Everyone opens one gift tag and finds out who
        they're giving to. Only they can see it.
      </p>

      <form className="sheet" onSubmit={create}>
        <h2>Start a group</h2>
        <p className="muted">You'll be the organizer.</p>
        <div className="field">
          <label htmlFor="gname">Group name</label>
          <input id="gname" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Dev team Christmas party" required maxLength={80} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="gpass">Organizer password</label>
          <input id="gpass" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            minLength={6} required autoComplete="new-password" />
          <p className="hint">At least 6 characters. You need it to manage the group, and it can't be recovered.</p>
        </div>
        {error && <div className="notice error" role="alert">{error}</div>}
        <button className="btn red block" disabled={busy}>{busy ? 'Creating group…' : 'Create group'}</button>
      </form>

      <section className="section">
        <h2>How it works</h2>
        <ol className="steps" style={{ marginTop: 18 }}>
          <li><div><strong>Create a group</strong><span>Give it a name and an organizer password.</span></div></li>
          <li><div><strong>Add everyone</strong><span>Paste the names. Each person gets a password to log in with.</span></div></li>
          <li><div><strong>Share one link</strong><span>Each person logs in and opens a tag. Their pick is saved and can't be changed.</span></div></li>
        </ol>
        <p className="privacy">To keep the app safe, Bunutan records when people log in and their approximate city, based on their network. It never records exact locations.</p>
      </section>
    </>
  );
}
