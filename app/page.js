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
    setBusy(false);
    if (data.error) return setError(data.error);
    router.push(`/g/${data.slug}/admin`);
  }

  return (
    <>
      <h1>🎁 Manito / Manita</h1>
      <p className="sub">Create a group, add your people, share the link. Everyone opens one card to find out who they're giving to, and only they can see it.</p>

      <form onSubmit={create}>
        <label>Group name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dev Team Christmas Party" required maxLength={80} />
        <label>Organizer password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
        <p className="muted">You'll use this to manage the group. Keep it; it can't be recovered.</p>
        {error && <div className="msg err">{error}</div>}
        <button disabled={busy}>{busy ? 'Creating…' : 'Create group'}</button>
      </form>
    </>
  );
}
