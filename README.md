# Green City — আমি গাছ

**One Seed. One Tree. One Greener Bangladesh.**

Green City is a 3D multiplayer tree-growing simulation game. Players start
with a barren piece of land in Bangladesh, plant one seed, water it, protect
it, and watch it grow — while connecting with other players, forming Tree
Families, and gradually transforming the whole virtual Bangladesh into a
green country.

This is a real interactive 3D browser game, not a dashboard. The main game
experience is a genuinely interactive 3D world built with Three.js and
React Three Fiber.

## How to play

1. Create an account, or sign in with the demo account below.
2. You receive a small barren plot and seeds in your inventory.
3. Click a brown plot, pick a seed, and your character walks over, digs and plants it.
4. Click a tree to select it, then Water, Fertilize, Inspect, Treat, Prune or Harvest —
   your character walks to the tree and performs the action.
5. Trees grow in stages (seed → sprout → seedling → young → growing → mature →
   flowering/fruiting) on server time. Growth is never instant: the server decides
   the next stage from timestamps, so trees keep ageing while you are offline.
6. Neglected trees lose water and nutrition, get sick, and can die. Treat disease
   with the right medicine; recovery takes time.
7. Earn XP and Green Points as your trees stay healthy and grow. Your score rewards
   living healthy trees, not seeds planted and abandoned.
8. Join or create a Tree Family, climb the leaderboard, and watch your division —
   then the whole of Bangladesh — turn green on the map.

### Demo login

No MongoDB is needed to try the game. Sign in with:

- Email: `rahima@greencity.demo`
- Password: `demo1234`

(The same demo account is offered as one tap on the `/game` sign-in screen.
A second demo player is `tanvir@greencity.demo` / `demo1234`, and
`admin@greencity.demo` / `demo1234` is the demo admin. Demo data is in-memory
only and resets when the server restarts.)

## Pages

- `/` — landing page
- `/game` — the playable 3D world (Three.js / React Three Fiber): your land,
  character, trees, HUD, shop, missions, families, leaderboard and notifications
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
`MONGODB_URI` the deployed app runs in demo mode (in-memory data, demo
logins above); with it, all game state is persistent in MongoDB Atlas.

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
