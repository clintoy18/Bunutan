// Each group is ONE JSON document stored under "group:<slug>":
// { slug, name, adminHash, createdAt, members: [{ id, name, passHash, receiverId, pickedAt }] }
// Production: Upstash Redis (add it from the Vercel Marketplace; env vars are set for you).
// Local dev without Redis env vars: in-memory (resets when the server restarts).
import { Redis } from '@upstash/redis';

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

// On Vercel, in-memory storage doesn't work: each request can hit a different server.
export const storageError = !redis && process.env.VERCEL
  ? 'Storage is not connected. In Vercel, add Upstash for Redis under Storage, connect it to this project, then redeploy.'
  : null;

const memory = (globalThis.__manitoMemory ??= { data: new Map(), locks: new Set() });

const key = (slug) => `group:${slug}`;
const lockKey = (slug) => `lock:${slug}`;

export async function getGroup(slug) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug || '')) return null;
  if (!redis) return memory.data.has(key(slug)) ? structuredClone(memory.data.get(key(slug))) : null;
  return (await redis.get(key(slug))) ?? null;
}

// Saves a brand-new group only if the slug is free. Returns true on success.
export async function createGroup(group) {
  if (!redis) {
    if (memory.data.has(key(group.slug))) return false;
    memory.data.set(key(group.slug), structuredClone(group));
    return true;
  }
  const ok = (await redis.set(key(group.slug), group, { nx: true })) === 'OK';
  if (ok) await redis.sadd('groups', group.slug);
  return ok;
}

// Every group, for the super admin page.
export async function listGroups() {
  if (!redis) return [...memory.data.values()].map((g) => structuredClone(g));
  const slugs = await redis.smembers('groups');
  const out = [];
  for (let i = 0; i < slugs.length; i += 100) {
    const chunk = slugs.slice(i, i + 100);
    const docs = await redis.mget(...chunk.map(key));
    docs.forEach((g) => g && out.push(g));
  }
  return out;
}

export async function deleteGroup(slug) {
  if (!redis) return memory.data.delete(key(slug));
  await redis.del(key(slug));
  await redis.srem('groups', slug);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs fn(group) while holding that group's lock, so two people can never draw the same person.
// fn mutates the group and may return a value; the group is saved afterwards.
export async function updateGroup(slug, fn) {
  const id = crypto.randomUUID();
  for (let i = 0; ; i++) {
    const ok = redis
      ? await redis.set(lockKey(slug), id, { nx: true, px: 8000 })
      : !memory.locks.has(slug) && memory.locks.add(slug);
    if (ok) break;
    if (i > 50) throw new Error('Busy, please try again.');
    await sleep(100);
  }
  try {
    const group = await getGroup(slug);
    if (!group) throw new Error('Group not found.');
    const result = await fn(group);
    if (redis) await redis.set(key(slug), group);
    else memory.data.set(key(slug), structuredClone(group));
    return result;
  } finally {
    if (redis) {
      if ((await redis.get(lockKey(slug))) === id) await redis.del(lockKey(slug));
    } else memory.locks.delete(slug);
  }
}
