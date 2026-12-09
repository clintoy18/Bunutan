import { getGroup, updateGroup } from '@/lib/store';
import { verifyPassword, setCookie, getCookie, clearCookie } from '@/lib/auth';
import { candidatesFor, pick } from '@/lib/draw';
import { locationFrom } from '@/lib/geo';

export const dynamic = 'force-dynamic';
const json = (data, status = 200) => Response.json(data, { status });
const WISHLIST_MAX = 500;

// Cookie value is "slug:memberId" and signed, so a login only works in its own group.
const memberCookie = (slug) => `m_${slug}`;
async function currentMemberId(slug) {
  const v = await getCookie(memberCookie(slug));
  return v?.startsWith(slug + ':') ? v.slice(slug.length + 1) : null;
}

export async function GET(_req, { params }) {
  const { slug } = await params;
  const group = await getGroup(slug);
  if (!group) return json({ error: 'Group not found.' }, 404);

  const id = await currentMemberId(slug);
  const me = group.members.find((m) => m.id === id);
  if (!me) {
    return json({ group: group.name, names: group.members.map((m) => m.name).sort((a, b) => a.localeCompare(b)) });
  }
  const receiver = group.members.find((m) => m.id === me.receiverId);
  return json({
    group: group.name,
    me: me.name,
    receiver: receiver?.name ?? null,
    pickedAt: me.pickedAt ?? null,
    // Your own wishlist, and the wishlist of the person you drew. Nobody else sees either.
    myWishlist: me.wishlist ?? '',
    receiverWishlist: receiver ? (receiver.wishlist ?? '') : null,
    receiverWishlistAt: receiver?.wishlistAt ?? null,
    cardsLeft: receiver ? 0 : candidatesFor(group, me.id).length,
  });
}

export async function POST(req, { params }) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));

  if (body.action === 'login') {
    const group = await getGroup(slug);
    if (!group) return json({ error: 'Group not found.' }, 404);
    const m = group.members.find((x) => x.name.toLowerCase() === String(body.name || '').toLowerCase());
    if (!m || !verifyPassword(String(body.password || ''), m.passHash)) {
      return json({ error: 'Wrong name or password.' }, 401);
    }
    const now = new Date().toISOString();
    const where = locationFrom(req);
    await updateGroup(slug, (g) => {
      const x = g.members.find((y) => y.id === m.id);
      if (x) { x.lastLoginAt = now; x.lastLocation = where; x.loginCount = (x.loginCount || 0) + 1; }
      g.lastActivityAt = now;
    });
    await setCookie(memberCookie(slug), `${slug}:${m.id}`);
    return json({ ok: true });
  }

  if (body.action === 'logout') {
    await clearCookie(memberCookie(slug));
    return json({ ok: true });
  }

  if (body.action === 'wishlist') {
    const id = await currentMemberId(slug);
    if (!id) return json({ error: 'Please log in again.' }, 401);
    const text = String(body.text ?? '').replace(/\r\n/g, '\n').trim().slice(0, WISHLIST_MAX);
    try {
      await updateGroup(slug, (group) => {
        const me = group.members.find((x) => x.id === id);
        if (!me) throw new Error('Please log in again.');
        me.wishlist = text;
        me.wishlistAt = new Date().toISOString();
        group.lastActivityAt = me.wishlistAt;
      });
      return json({ ok: true, myWishlist: text });
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }

  if (body.action === 'pick') {
    const id = await currentMemberId(slug);
    if (!id) return json({ error: 'Please log in again.' }, 401);
    try {
      const where = locationFrom(req);
      const receiver = await updateGroup(slug, (group) => {
        const r = pick(group, id);
        const me = group.members.find((x) => x.id === id);
        if (me && !me.pickedFrom) me.pickedFrom = where;
        group.lastActivityAt = new Date().toISOString();
        return r;
      });
      return json({ receiver });
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }

  return json({ error: 'Unknown action.' }, 400);
}
