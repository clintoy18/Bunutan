import { listGroups, deleteGroup } from '@/lib/store';
import { safeEqual, setCookie, getCookie, clearCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const json = (data, status = 200) => Response.json(data, { status });

// Super admin is switched off unless SUPER_ADMIN_PASSWORD is set.
const PASSWORD = process.env.SUPER_ADMIN_PASSWORD || '';
const isSuper = async () => !!PASSWORD && (await getCookie('super')) === 'yes';

// Usage across every group. Pairings (who got whom) are never included.
async function overview() {
  const groups = await listGroups();
  const rows = groups
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      createdAt: g.createdAt ?? null,
      createdFrom: g.createdFrom ?? 'Unknown',
      lastActivityAt: g.lastActivityAt ?? g.createdAt ?? null,
      members: g.members.map((m) => ({
        name: m.name,
        picked: !!m.receiverId,
        pickedAt: m.pickedAt ?? null,
        pickedFrom: m.pickedFrom ?? null,
        lastLoginAt: m.lastLoginAt ?? null,
        lastLocation: m.lastLocation ?? null,
        loginCount: m.loginCount ?? 0,
      })),
    }))
    .sort((a, b) => String(b.lastActivityAt).localeCompare(String(a.lastActivityAt)));

  const people = rows.flatMap((g) => g.members);
  const places = {};
  for (const loc of [...rows.map((g) => g.createdFrom), ...people.map((m) => m.lastLocation).filter(Boolean)]) {
    places[loc] = (places[loc] || 0) + 1;
  }
  return {
    totals: {
      groups: rows.length,
      people: people.length,
      picked: people.filter((m) => m.picked).length,
      logins: people.reduce((n, m) => n + m.loginCount, 0),
    },
    places: Object.entries(places).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([place, count]) => ({ place, count })),
    groups: rows,
  };
}

export async function GET() {
  if (!PASSWORD) return json({ disabled: true });
  if (!(await isSuper())) return json({ needLogin: true });
  return json(await overview());
}

export async function POST(req) {
  if (!PASSWORD) return json({ error: 'Super admin is not set up.' }, 404);
  const body = await req.json().catch(() => ({}));

  if (body.action === 'login') {
    if (!safeEqual(String(body.password || ''), PASSWORD)) return json({ error: 'Wrong password.' }, 401);
    await setCookie('super', 'yes');
    return json({ ok: true });
  }
  if (!(await isSuper())) return json({ error: 'Not logged in.' }, 401);

  if (body.action === 'logout') {
    await clearCookie('super');
    return json({ ok: true });
  }
  if (body.action === 'deleteGroup') {
    if (!/^[a-z0-9-]{3,60}$/.test(body.slug || '')) return json({ error: 'Unknown group.' }, 400);
    await deleteGroup(body.slug);
    return json(await overview());
  }
  return json({ error: 'Unknown action.' }, 400);
}
