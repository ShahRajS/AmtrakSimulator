# Ticket to Ride Online (USA Edition)

An online web mockup of **Ticket to Ride (USA Edition)** built with Next.js (App Router), TypeScript, and Tailwind CSS — designed for zero-config deployment on **Vercel**, with user accounts, online multiplayer rooms, AI bot opponents, and a dashboard route reserved for Phase 2.

## Implemented Gameplay Features

Based on [`ticket-to-ride-complete-rules-card-reference.md`](./ticket-to-ride-complete-rules-card-reference.md):

- **Full USA Edition Board:** All 36 cities, 100 official routes (including all double routes with parallel track geometry), 110 Train Car Cards (12 × 8 colors + 14 Locomotives), and all 30 official Destination Tickets.
- **Official Turn Rules:**
  - **Draw Train Car Cards:** Draw 2 cards (face-up or blind). Face-up Locomotive counts as both draws; blind Locomotive still allows a 2nd draw. Automatic **3-Locomotive face-up wipe & refill** and discard pile reshuffle.
  - **Claim a Route:** Colored routes, gray routes (any single color), and wild Locomotives with selectable payment combinations. Enforces **2–3 player** (only one track of double routes open) vs **4–5 player** (both tracks open to different players) rules.
  - **Draw Destination Tickets:** Initial deal of 3 (keep ≥ 2); mid-game draw of 3 (keep ≥ 1); unkept tickets returned to bottom of deck.
- **Endgame & Final Scoring:**
  - Final round triggers when any player drops to **2, 1, or 0** plastic train cars, giving every player (including the triggering player) one final turn.
  - Automatic graph connectivity check for completed (`+pts`) vs incomplete (`-pts`) Destination Tickets.
  - Exact **Longest Continuous Path (+10 pts)** solver (allows loops and revisiting cities without reusing any single route/train car; awards +10 to all tied players).
  - Official tiebreakers: highest total score → most completed Destination Tickets → Longest Continuous Path holder.
- **Online Multiplayer, AI Bots, and Accounts:**
  - Email/username + password account registration & sign-in (with `scrypt` password hashing and HMAC-signed `HttpOnly` session cookies), plus 1-click Guest sessions.
  - Shareable 6-character room codes, live state sync, private hands & secret tickets filtered server-side, AI bot opponents, and local pass-and-play mode.
  - Placeholder `/dashboard` route wired to the authenticated user, ready to expand later.

## Local Development

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Import this repository into Vercel (auto-detects Next.js).
2. Add environment variables in **Project Settings → Environment Variables**:
   - `SESSION_SECRET`: a random 32+ character string for signing session cookies.
   - *(Recommended for persistent multi-instance accounts & online rooms)* Connect **Upstash Redis** (or **Vercel KV**) from the Vercel Storage marketplace so `KV_REST_API_URL` & `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) are injected automatically. Without Redis/KV configured, the app falls back to a local JSON store (`./.data/store.json` locally, `/tmp/ttr-online-store.json` in serverless).
