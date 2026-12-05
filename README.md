# Green City — আমি গাছ

**One Seed. One Tree. One Greener Bangladesh.**

Green City is a 3D multiplayer tree-growing simulation game. You land in a
hot, dry desert with a few seeds. Plant them, fetch water from the pond,
care for them, sell their fruit, and watch the desert turn green — people
arrive, houses appear, and the settlement becomes a city you name. No login
is needed: you start instantly as a guest.

This is a real interactive 3D browser game, not a dashboard. The main game
experience is a genuinely interactive 3D world built with Three.js and
React Three Fiber.

## How to play

1. Open the game — you start instantly as a guest, in a desert, with seeds.
2. Click a dry plot, pick a seed, and your farmer walks over, digs and plants it.
3. Click a tree, then Water — your farmer first walks to the pond, fills a
   clay pot, then waters the tree. Fertilize, Inspect, Treat, Prune or
   Harvest from the same icon menu.
4. Trees grow in stages (seed → sprout → seedling → young → growing → mature →
   flowering/fruiting) on server time. Growth is never instant: the server decides
   the next stage from timestamps, so trees keep ageing while you are offline.
5. Neglected trees lose water and nutrition, get sick, and can die. Treat disease
   with the right medicine; recovery takes time.
6. Harvested fruit sells for coins. Spend coins in the shop on more seeds and
   medicine. Earn XP as your trees stay healthy and grow. Your score rewards
   living healthy trees, not seeds planted and abandoned.
7. As living trees grow, the desert turns green, villagers arrive, houses and
   a fruit stall appear — and at town stage you name your city. Join or create
   a Tree Family, climb the leaderboard, and watch your division — then the
   whole of Bangladesh — turn green on the map.

### Guest play (no login)

No MongoDB and no account are needed to try the game: opening `/game` creates
a guest player automatically (starter seeds: mango ×3, guava ×2, fertilizer
×1, medicine ×1). The guest id is kept in the session cookie and in
localStorage (`gc_guest_id`). Demo data is in-memory only and resets when the
server restarts; with MongoDB configured (see below), all game state is
persistent in MongoDB Atlas.

The old demo accounts still exist for testing (`rahima@greencity.demo` /
`demo1234`, `tanvir@greencity.demo` / `demo1234`,
`admin@greencity.demo` / `demo1234`) — they are no longer shown in the game.

## Pages

- `/` — redirects straight into `/game` (the game is the screen; no landing page, no navigation)
- `/game` — the playable 3D world (Three.js / React Three Fiber): your desert
  land, farmer, trees, pond, HUD, shop, missions, families, leaderboard and
  notifications — no login required, guest play
- `/map` — Bangladesh world map: all 8 divisions as a schematic map with live
  green coverage, world-progression stages (Personal Land → Neighbourhood →
  Village → Upazila → District → Division → Bangladesh) and the 0–100%
  greening milestones. Tile positions are schematic, not real coordinates.
- `/families` — create / join / leave Tree Families, family activity feed
- `/leaderboard` — player, Tree Family and division rankings
- `/profile` — character (display name, character name, outfit colour), level
  and XP, your trees, your missions, sound setting
- `/login`, `/register` — auth

## Tech stack

- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- Three.js + React Three Fiber 8 + Drei 9 (React 18)
- MongoDB Atlas + Mongoose (server-authoritative game state)
- bcryptjs + jsonwebtoken (HTTP-only cookie auth), Zod validation
- Framer Motion, Lucide icons

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in MONGODB_URI and JWT_SECRET
npm run dev                  # http://localhost:3000
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes, for real data | MongoDB Atlas connection string. Leave empty for demo mode. |
| `JWT_SECRET` | Yes, in production | Long random string for auth cookies. |
| `NEXT_PUBLIC_APP_URL` | No | Public base URL of the deployed app. |

Never commit `.env.local` or any real secret. See `.env.example`.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run seed` — seed species, shop items, missions and achievements into
  MongoDB: `MONGODB_URI="mongodb+srv://..." npm run seed` (creates no users)
- `npm run bootstrap-admin` — create the first admin account from env vars:
  `ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="<redacted>" MONGODB_URI="mongodb+srv://..." npm run bootstrap-admin`
  (the password is never hardcoded — it comes only from `ADMIN_PASSWORD` and
  is stored as a bcrypt hash)

## Deployment

Deploy from GitHub (`mdsumondev/green-city`, branch `main`) to Vercel.
Set `MONGODB_URI` and `JWT_SECRET` as sensitive environment variables in
Vercel (production + preview) and redeploy after changing them. Without
`MONGODB_URI` the deployed app runs in demo mode (in-memory data, guest play);
with it, all game state is persistent in MongoDB Atlas.

## Project status

Phase 1: scaffold — Next.js app, Tailwind theme, landing page.
Phase 2: game engine, models, auth, tree lifecycle, health/disease, economy,
families, regions, weather, missions, seed + admin bootstrap scripts.
Phase 3: playable 3D game at `/game` — Three.js / React Three Fiber scene,
character with walk/dig/plant/water/treat animations, HUD, shop, tutorial,
sound, day/night toggle, WebGL fallback.
Phase 4: Bangladesh map page, Tree Family / leaderboard / profile pages,
HUD polish, full build test. All four phases are pushed to GitHub
(`mdsumondev/green-city`, branch `main`).
Phase 5: desert-start redesign — guest play with no login, farmer character,
pond water-fetching, fruit selling for coins, progressive greening, villagers
and houses arriving as the settlement grows into a nameable city, icon-led
HUD, root redirects straight into the game.

## Known gaps

- **No WebSocket realtime yet.** Multiplayer state is shared through the
  REST APIs with polling/refresh on load and after actions; there is no live
  presence or live garden visiting. Family chat is an activity feed, not a
  chat room.
- **Character customisation is outfit colour only.** Hair, skin and outfit
  styles exist in the avatar model but have no editor yet.
- **Day/night is a manual toggle** (moon button in the game HUD). There is no
  automatic day–night cycle or seasonal cycle yet.
- **No per-transaction XP history view.** XP is recorded server-side per
  transaction, but no API or page exposes the history yet.
- **Family ranking is by member count.** Player and division rankings use
  healthy living trees; family scoring from healthy trees is not yet tracked.
- **The Bangladesh map is schematic.** Division tiles are arranged roughly
  like Bangladesh for gameplay; it does not draw real administrative
  boundaries or use real coordinates.
- **No real-money purchases.** The economy is Green Points / XP / seeds only,
  earned through gameplay.
