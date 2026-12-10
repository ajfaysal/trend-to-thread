# Trend-to-Thread — AI Content Agent

**Trending topic in. Thread + video script out.**

Trend-to-Thread is an AI content agent for creators. Type a topic — or pick one
from the live trends feed — and it researches the topic from free public sources,
picks an angle for your niche, and drafts a ready-to-post package:

- an **8-post X / Twitter thread** (every post counted, all under 280 chars)
- a **75-second video script** with timestamps, narration and on-screen text
- **3 title options** and niche hashtags
- **real sources** (Wikipedia + Hacker News) with links
- an **interactive posting checklist** and a one-click **Markdown export**

Built as a showcase project by **MD Faysal Howlader** ([GitHub: ajfaysal](https://github.com/ajfaysal) ·
[X: @0xFaysalAI](https://x.com/0xFaysalAI)) — Solana / Web3 developer, AI-automation
builder and content creator.

## Why this, not a caption generator?

A caption tool (prompt → title + hashtags) is a form. This is an **agent**: it
goes and finds what's trending *right now*, researches it from live sources,
reasons about an angle for a niche, and produces two formats (thread + video)
from one run. That matches the author's actual work — Web3 research, AI
automation and daily video/content creation — and it demos a full pipeline
(live data → research → drafting → export), not just a template.

## Features

| Feature | How it works |
|---|---|
| Live trends feed | Hacker News top stories + CoinGecko trending coins, fetched server-side on every load. No key. |
| Live research | Wikipedia REST summary + Hacker News Algolia search for the topic. Facts are quoted from the summary; if a source is unreachable the UI says so instead of inventing one. |
| Thread drafting | Local drafting engine (`lib/agent.ts`): hook → context → 3 insights → nuance → takeaway → CTA. Posts are hard-capped at 280 chars and every post shows its count. |
| Video script | 6 beats / 75 seconds with timestamps, narration and on-screen text, reusing the same researched facts. |
| Niche + tone | Web3 / Solana, AI, Tech, General × Educational, Contrarian, Hype, Beginner-friendly. |
| Copy + export | Copy the whole thread or any single post; download the full package as Markdown. |
| Posting checklist | 6-step checklist with checkboxes (verify sources, post as a reply-chain, pin, repurpose as a Short/Reel…). |
| Optional AI polish | If `OPENAI_API_KEY` is set, the thread gets one polish pass via OpenAI (`gpt-4o-mini`). Without a key the local engine is used and the UI says "AI polish: off". |

## Tech stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript** (strict)
- **Tailwind CSS** for styling
- No database, no auth, no paid services. Server routes only call free public
  APIs (Wikipedia, Hacker News, CoinGecko).

## How to run

```bash
npm install
npm run dev        # http://localhost:3000
# or
npm run build && npm start
```

No API key is needed. To enable the optional OpenAI polish pass:

```bash
cp .env.example .env.local   # then fill in OPENAI_API_KEY
```

## How it works

```
Topic (typed or picked from live trends)
  └─► POST /api/generate
        ├─► researchTopic() — Wikipedia summary + HN search (8s timeout each)
        │     Disambiguation pages are detected and never used as facts.
        ├─► draftContent() — angle, thread, script, titles, hashtags, checklist
        └─► polishThread() — only if OPENAI_API_KEY is set; on any failure
              the local draft is returned unchanged and labelled as such
  └─► UI: thread (with char counts) · script · sources · checklist · .md export

GET /api/trends — HN top stories + CoinGecko trending (labelled live/fallback)
```

### What's local vs what needs a key

- **Local / free, always on:** trends, research, drafting, script, export.
  No LLM call happens unless a key is configured.
- **Optional (BYO key only):** one OpenAI polish pass on the thread text.
  The response carries `aiEnhanced: true/false` and the UI displays it, so a
  draft is never presented as LLM-written when it wasn't.
- **Never:** no secrets are hardcoded, no credentials are committed
  (`.env.example` has blank keys only, `.gitignore` covers `.env*`).

## Screenshots

*(Add screenshots after first run — placeholders:)*

- `public/screenshots/home.png` — homepage with topic input + live trends
- `public/screenshots/thread.png` — generated thread with char counts
- `public/screenshots/script-and-sources.png` — video script, sources, checklist

## Project structure

```
app/
  page.tsx               # UI: input, trends, thread, script, sources, checklist
  api/generate/route.ts  # POST /api/generate — research + draft (+ optional polish)
  api/trends/route.ts    # GET  /api/trends   — live HN + CoinGecko trends
lib/
  agent.ts               # local drafting engine (thread, script, titles, hashtags)
  sources.ts             # Wikipedia + Hacker News research (free, no key)
  llm.ts                 # optional OpenAI polish (key-gated, graceful fallback)
  types.ts               # shared types
docs/TEST_RESULTS.md     # real end-to-end test evidence
DEMO_SCRIPT.md           # ~2 minute demo script
```

## Known limitations

- **The local engine is template + research driven, not an LLM.** Without a
  key, drafts are structured and factual but formulaic — the polish pass is
  what makes them sound human. This is stated in the UI, not hidden.
- **Wikipedia is a summary, not a news wire.** For fast-moving news the
  summary may be thin or missing (e.g. "Bitcoin ETF" has no summary page);
  the agent then drafts from the topic + HN discussion links and says so.
- **Hacker News search is relevance-ranked, not recency-ranked**, so some
  returned discussion links can be old. Always open the sources before posting.
- **Facts come from one summary (max 4 sentences).** If the summary is short,
  insight posts fall back to generic angle text rather than repeating a fact —
  by design, never fabricated.
- **No scheduling / auto-posting.** Posting to X is deliberately manual:
  the checklist exists so a human verifies sources before anything goes live.

## Test evidence

See [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) — 3 real topics tested
end-to-end on 2026-12-10 (Solana, AI agents, Bitcoin ETF), plus the live
trends endpoint and the empty-topic error case. `npm run build` passes.
