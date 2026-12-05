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

1. Create an account and your character.
2. You receive a small barren plot and one seed.
3. Prepare the soil, dig, plant the seed, cover it and water it.
4. Care for the sprout: water, fertilise, remove weeds, treat disease.
5. Earn XP and Green Points as your trees stay healthy and grow.
6. Unlock new species, join a Tree Family, and help your neighbourhood,
   district and division turn green.
7. The greatest achievement is not how many seeds you plant — it is how
   many healthy trees you keep alive.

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
- `npm run seed` — seed demo species / game data (Phase 2+)
- `npm run bootstrap-admin` — create the first admin account (Phase 2+)

## Deployment

Deploy from GitHub (`mdsumondev/green-city`, branch `main`) to Vercel.
Set `MONGODB_URI` and `JWT_SECRET` as sensitive environment variables in
Vercel (production + preview) and redeploy after changing them.

## Project status

Phase 1: scaffold only — Next.js app, Tailwind theme, placeholder landing
linking to `/game`. The full 3D game, game engine, multiplayer and
Bangladesh map arrive in later phases.
