'use client';
import { useState } from 'react';

const MAX = 500;

// The member's own wishlist. Only the person who draws them will see it.
export function MyWishlist({ api, initial }) {
  const [text, setText] = useState(initial || '');
  const [saved, setSaved] = useState(initial || '');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const dirty = text.trim() !== saved;

  async function save(e) {
    e.preventDefault();
    setBusy(true); setStatus('');
    const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'wishlist', text }) });
    const out = await res.json().catch(() => ({ error: 'Could not save. Try again.' }));
    setBusy(false);
    if (out.error) return setStatus(out.error);
    setSaved(out.myWishlist); setText(out.myWishlist); setStatus(out.myWishlist ? 'Wishlist saved.' : 'Wishlist cleared.');
  }

  return (
    <form className="sheet section" onSubmit={save}>
      <h2>Your wishlist</h2>
      <p className="muted">Only the person who picks you will see this. A few words is fine, or describe what you'd like.</p>
      <div className="field">
        <label htmlFor="wish" className="sr-only">Your wishlist</label>
        <textarea id="wish" value={text} maxLength={MAX} onChange={(e) => { setText(e.target.value); setStatus(''); }}
          placeholder={'Books, anything matcha, a plain black hoodie (size M)'} style={{ minHeight: 110 }} />
      </div>
      <div className="row">
        <span className="muted" aria-live="polite">{status || `${text.length}/${MAX}`}</span>
        <button className="btn" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save wishlist'}</button>
      </div>
    </form>
  );
}

// The wishlist of the person this member drew.
export function TheirWishlist({ name, text, updatedAt, late }) {
  return (
    <section className={`sheet section wish ${late ? 'appear-late' : ''}`}>
      <h2>{name}'s wishlist</h2>
      {text ? (
        <>
          <p className="wish-text">{text}</p>
          {updatedAt && <p className="muted" style={{ margin: 0 }}>Updated {new Date(updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</p>}
        </>
      ) : (
        <p className="muted" style={{ margin: 0 }}>{name} hasn't added a wishlist yet. Check back closer to the exchange.</p>
      )}
    </section>
  );
}
