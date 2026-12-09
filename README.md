# Bunutan 🎁

A simple Manito / Manita (Secret Santa) app.

A simple Secret Santa app. Anyone can create a group, add members and share one link.
Each member logs in, opens one card and sees their manito/manita. The pick is saved,
it can't be redone, and only that member can see it. Not even the organizer sees the pairs.

Built with Next.js (React) and Upstash Redis.

## How it works

- `/` : create a group (group name + organizer password)
- `/g/<group>/admin` : organizer page. Add members (`Name` or `Name, password`, one per line),
  set a default password, see who has picked, give someone a new password, reset all picks.
- `/g/<group>` : the link you share. Members pick their name, enter their password, open a card.

- `/super` : super admin (only if `SUPER_ADMIN_PASSWORD` is set). Every group, its people,
  who has picked, last login time, approximate city/country, and the top places. Pairings are
  never shown. You can delete a group from here.

Wishlists: after logging in, each member can write a wishlist (up to 500 characters, a few words
or a description) and change it any time. Only the person who drew them sees it, under the
revealed tag. Organizers and the super admin never see wishlists.

The draw rules: you never get yourself, no two people get the same person, and the last
person is never left with only themselves.

Organizers can add people at any time without changing anyone's pick. The one exception: if
everyone has already picked, add at least two people at once so they can draw each other.
People can only be removed while no pick involves them.

Locations come from Vercel's IP geolocation headers (city and country only). IP addresses are
not stored. A notice on the home page and login form tells people this is recorded.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Redis env vars the data is kept in memory and is
cleared when the server restarts, which is fine for trying it out.

## Deploy to Vercel

1. Push this folder to a GitHub repo and import it in Vercel.
2. In the Vercel project go to **Storage → Marketplace → Upstash (Redis)**, create a free
   database and connect it to the project. This sets the Redis env vars for you.
3. Under **Settings → Environment Variables** add `SESSION_SECRET` with a long random string
   (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), and
   `SUPER_ADMIN_PASSWORD` if you want the super admin page.
4. Redeploy.

## Files

```
app/page.js                     create-a-group page
app/g/[slug]/page.js            member login + cards + reveal
app/g/[slug]/admin/page.js      organizer page
app/super/page.js               super admin page
app/api/super/route.js          super admin data (all groups, usage, locations)
components/Wishlist.js          wishlist editor and the drawn person's wishlist
lib/geo.js                      approximate location from Vercel headers
app/api/groups/route.js         create group
app/api/g/[slug]/member/route.js  member login / pick
app/api/g/[slug]/admin/route.js   organizer actions
lib/store.js                    Redis (or in-memory) storage, one JSON document per group
lib/draw.js                     the pick logic
lib/auth.js                     password hashing + signed cookies
```
