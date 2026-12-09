import { getGroup, updateGroup } from '@/lib/store';
import { hashPassword, verifyPassword, generatePassword, setCookie, getCookie, clearCookie } from '@/lib/auth';
import { lateAddProblem, canRemove } from '@/lib/draw';

export const dynamic = 'force-dynamic';
const json = (data, status = 200) => Response.json(data, { status });

const MAX_MEMBERS = 200;
const adminCookie = (slug) => `a_${slug}`;
const isAdmin = async (slug) => (await getCookie(adminCookie(slug))) === slug;

// The organizer sees who has picked, never who got whom.
const overview = (group) => ({
  group: group.name,
  started: group.members.some((m) => m.receiverId),
  members: group.members.map((m) => ({ id: m.id, name: m.name, picked: !!m.receiverId, pickedAt: m.pickedAt ?? null, canRemove: canRemove(group, m) })),
});

export async function GET(_req, { params }) {
  const { slug } = await params;
  const group = await getGroup(slug);
  if (!group) return json({ error: 'Group not found.' }, 404);
  if (!(await isAdmin(slug))) return json({ group: group.name, needLogin: true });
  return json(overview(group));
}

export async function POST(req, { params }) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const group = await getGroup(slug);
  if (!group) return json({ error: 'Group not found.' }, 404);

  if (body.action === 'login') {
    if (!verifyPassword(String(body.password || ''), group.adminHash)) return json({ error: 'Wrong organizer password.' }, 401);
    await setCookie(adminCookie(slug), slug);
    return json({ ok: true });
  }
  if (!(await isAdmin(slug))) return json({ error: 'Not logged in.' }, 401);

  if (body.action === 'logout') {
    await clearCookie(adminCookie(slug));
    return json({ ok: true });
  }

  try {
    // Lines like "Juan" or "Juan, hispassword". No password = the default one, or auto-generated.
    if (body.action === 'add') {
      const created = await updateGroup(slug, (g) => {
        const out = [];
        const toAdd = [];
        for (const line of String(body.lines || '').split('\n')) {
          const [rawName, ...rest] = line.split(',');
          const name = rawName.trim().slice(0, 60);
          if (!name) continue;
          const taken = [...g.members, ...toAdd].some((m) => m.name.toLowerCase() === name.toLowerCase());
          if (taken) { out.push({ name, error: 'already in the group' }); continue; }
          if (g.members.length + toAdd.length >= MAX_MEMBERS) { out.push({ name, error: `limit of ${MAX_MEMBERS} people` }); continue; }
          toAdd.push({ name, password: rest.join(',').trim() || String(body.defaultPassword || '').trim() || generatePassword() });
        }
        const problem = lateAddProblem(g, toAdd.length);
        if (problem) throw new Error(problem);
        for (const { name, password } of toAdd) {
          g.members.push({ id: crypto.randomUUID(), name, passHash: hashPassword(password), receiverId: null, pickedAt: null,
                           addedAt: new Date().toISOString() });
          out.push({ name, password });
        }
        g.lastActivityAt = new Date().toISOString();
        return out;
      });
      return json({ created, ...overview(await getGroup(slug)) });
    }

    if (body.action === 'resetPassword') {
      const password = generatePassword();
      const name = await updateGroup(slug, (g) => {
        const m = g.members.find((x) => x.id === body.id);
        if (!m) throw new Error('Member not found.');
        m.passHash = hashPassword(password);
        return m.name;
      });
      return json({ created: [{ name, password }], ...overview(await getGroup(slug)) });
    }

    if (body.action === 'remove') {
      await updateGroup(slug, (g) => {
        const m = g.members.find((x) => x.id === body.id);
        if (!m) throw new Error('Person not found.');
        if (!canRemove(g, m)) throw new Error(`${m.name} can't be removed because picks already involve them. Start over to change this.`);
        if (g.members.filter((x) => !x.receiverId && x.id !== m.id).length === 1 && g.members.some((x) => x.receiverId)) {
          throw new Error(`Removing ${m.name} would leave the last person with nobody to draw. Add someone else first.`);
        }
        g.members = g.members.filter((x) => x.id !== m.id);
      });
      return json(overview(await getGroup(slug)));
    }

    if (body.action === 'resetPicks') {
      if (body.confirm !== 'RESET') throw new Error('Type RESET to confirm.');
      await updateGroup(slug, (g) => g.members.forEach((m) => { m.receiverId = null; m.pickedAt = null; m.pickedFrom = null; }));
      return json(overview(await getGroup(slug)));
    }
  } catch (e) {
    return json({ error: e.message }, 400);
  }
  return json({ error: 'Unknown action.' }, 400);
}
