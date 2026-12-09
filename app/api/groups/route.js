import crypto from 'node:crypto';
import { createGroup, storageError } from '@/lib/store';
import { hashPassword, setCookie } from '@/lib/auth';
import { locationFrom } from '@/lib/geo';

export const dynamic = 'force-dynamic';
const json = (data, status = 200) => Response.json(data, { status });

const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'group';

// Anyone can create a group. The creator becomes its organizer.
export async function POST(req) {
  if (storageError) return json({ error: storageError }, 503);
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 80);
  const password = String(body.password || '');
  if (!name) return json({ error: 'Give your group a name.' }, 400);
  if (password.length < 6) return json({ error: 'Organizer password must be at least 6 characters.' }, 400);

  for (let i = 0; i < 5; i++) {
    const slug = `${slugify(name)}-${crypto.randomBytes(3).toString('hex')}`;
    const ok = await createGroup({
      slug, name, adminHash: hashPassword(password), members: [],
      createdAt: new Date().toISOString(), createdFrom: locationFrom(req), lastActivityAt: new Date().toISOString(),
    });
    if (ok) {
      await setCookie(`a_${slug}`, slug);
      return json({ slug });
    }
  }
  return json({ error: 'Could not create the group, try again.' }, 500);
}
