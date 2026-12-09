import crypto from 'node:crypto';

// Who can `me` still draw? Not themselves, not someone already taken,
// and never a pick that leaves the last person with only themselves.
export function candidatesFor(state, meId) {
  const taken = new Set(state.members.map((m) => m.receiverId).filter(Boolean));
  const free = state.members.map((m) => m.id).filter((id) => !taken.has(id));
  const othersLeft = state.members.filter((m) => !m.receiverId && m.id !== meId).map((m) => m.id);

  return free.filter((c) => {
    if (c === meId) return false;
    const freeAfter = free.filter((id) => id !== c);
    const deadEnd = othersLeft.length === 1 && freeAfter.length === 1 && freeAfter[0] === othersLeft[0];
    return !deadEnd;
  });
}

// Mutates state. Returns the receiver's name (or the existing one if already picked).
export function pick(state, meId) {
  const me = state.members.find((m) => m.id === meId);
  if (!me) throw new Error('Member not found.');
  if (!me.receiverId) {
    const options = candidatesFor(state, meId);
    if (!options.length) throw new Error('Nobody left to pick. Ask the organizer.');
    me.receiverId = options[crypto.randomInt(options.length)];
    me.pickedAt = new Date().toISOString();
  }
  return state.members.find((m) => m.id === me.receiverId).name;
}

// Can these new people be added without changing anyone's existing pick?
// Only impossible when everyone has already picked and just one person is added:
// they would have nobody to draw except themselves.
export function lateAddProblem(group, addingCount) {
  if (addingCount === 0) return null;
  const started = group.members.some((m) => m.receiverId);
  const waiting = group.members.filter((m) => !m.receiverId).length;
  if (started && waiting === 0 && addingCount === 1) {
    return 'Everyone has already picked, so one new person would have nobody to draw. Add at least two people so they can draw each other, or start over.';
  }
  return null;
}

// A member can be removed only if nothing depends on them yet.
export function canRemove(group, member) {
  return !member.receiverId && !group.members.some((m) => m.receiverId === member.id);
}
