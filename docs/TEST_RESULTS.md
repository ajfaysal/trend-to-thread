# Test results — Trend-to-Thread

**Date:** 2026-12-10, ~11:15–11:20 +06 (Asia/Dhaka) / 05:15–05:20 UTC
**Tester:** Muse (subagent build + test)
**Environment:** Node v24.22.1, npm 10.9.4, Next.js 14.2.5, no API keys set
(`OPENAI_API_KEY` unset — local drafting engine only, as intended).

## Build

| Command | Result |
|---|---|
| `npm install` | ✅ 104 packages, 15s |
| `npm run build` | ✅ Pass (after one fix: added `"target": "ES2017"` to `tsconfig.json` — `Set` spread failed type-checking under the default ES5 target) |
| `npm run dev` (port 3200) | ✅ Served, homepage `GET /` → 200 |
| `npm run start` (production, port 3201) | ✅ Homepage 200, `POST /api/generate` 200 |

## End-to-end tests (dev server, port 3200)

### Test 1 — "Solana", niche web3, tone educational

- `POST /api/generate` → **200 in 5.8s**
- `researchLive: true`, `aiEnhanced: false` (no key — correct)
- Sources (4): Wikipedia `Solana` + 3 Hacker News discussion links
- Thread: **8 posts, all distinct, max 160 chars** (limit 280)
- Script: 6 beats / 75s. Checklist: 6 items. Hashtags: `#solana #Web3 #Crypto`
- Titles: "Solana: What Actually Matters (And What Doesn't)" + 2 more
- Hook (post 1/8, 143 chars): *"Most people are getting this wrong. Here's the simple version: Solana — what it means for builders and holders — not just the price. 🧵 (8)"*
- **Bug found & fixed during testing:** the Wikipedia "Solana" page is a
  disambiguation page, so the first version repeated its single sentence
  ("Solana most commonly refers to…") across 3 posts. Fixed in `lib/sources.ts`
  (disambiguation pages yield a source link but no summary/facts) and
  `lib/agent.ts` (distinct facts only; generic angle text when facts run out).
  Retest after fix: 8/8 distinct posts, no repeated sentence, hashtags
  deduped case-insensitively (`#solana` vs `#Solana`).

### Test 2 — "AI agents", niche ai, tone beginner (retest after fix)

- `POST /api/generate` → **200**
- `researchLive: true`, `aiEnhanced: false`
- Sources (4): Wikipedia `AI agent` + 3 HN links
- Summary (real, from Wikipedia): *"An AI agent is an artificial intelligence
  system that can autonomously pursue goals, make decisions and take actions…"*
- Thread: **8 posts, all distinct, max 179 chars**
- Post 2/8 (139 chars): *"First, the facts: An AI agent is an artificial intelligence system that can autonomously pursue goals, make decisions and take actions."*
- Hashtags: `#agents #AI #AIAgents #BuildInPublic`

### Test 3 — "Bitcoin ETF", niche web3, tone educational

- `POST /api/generate` → **200 in 1.9s**
- `researchLive: true` (HN sources found), but **no Wikipedia summary page**
  exists for "Bitcoin ETF" — the response says so honestly:
  *"No live summary was available for 'Bitcoin ETF' — the draft below is built
  from the topic and the selected angle, and every source is labelled."*
- Sources (3): HN — "Spot Bitcoin ETF receives official approval from the SEC",
  "No Bitcoin ETFs at Vanguard (2024)", "Bitcoin ETF research finds that 95%
  of Bitcoin volume is fake"
- Thread: **8 posts, all distinct, max 160 chars**; script 6 beats / 75s
- Hashtags: `#bitcoin #etf #Solana #Web3 #Crypto`

### Test 4 — Live trends endpoint

- `GET /api/trends` → **200, `live: true`, 10 items**
- 6 Hacker News top stories (e.g. "Meta's Universal Brain Model: one encoder
  for five brain devices, 113k hours", "Fortinet confirms FortiManager auth
  bypass exploited in the wild (CVSS 9.6)") + 4 CoinGecko trending coins
  (Bitcoin, Pudgy Penguins, Saturn, IoTeX), each with a real source URL.

### Test 5 — Error case

- `POST /api/generate` with `{"topic": ""}` → **400**,
  `{"error": "topic is required."}` ✅

### Test 6 — Production smoke test (after final build)

- `npm run start`, port 3201: homepage **200**, `POST /api/generate`
  ("Solana") **200** — 8 posts, max 160 chars, 4 sources, `researchLive: true`.

## What was NOT tested

- The optional OpenAI polish pass (`lib/llm.ts`) — no key was available and
  none was created for testing. The code path is key-gated and falls back to
  the local draft on any failure; it is labelled untested in the README's
  limitations only by omission here. Do not claim it works until tested with
  a real key.
- Real posting to X/Twitter — deliberately out of scope (manual posting only).
- Browser UI clicking (copy buttons, checklist checkboxes, .md download) —
  verified by code inspection and by the API responses the UI renders, not by
  a live browser session.

## Verdict

✅ **Pass.** `npm install`, `npm run build`, `npm run dev` and `npm run start`
all work. 3 real topics + trends + error case all return real, distinct,
under-280-char drafts with real sources. One real bug found in testing
(disambiguation-page repetition) and fixed + retested.
