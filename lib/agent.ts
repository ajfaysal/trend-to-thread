import type { GenerateResponse, Niche, ScriptBeat, Source, ThreadPost, Tone } from "./types";

function cap(text: string, max = 278): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

function keywords(topic: string): string[] {
  const stop = new Set(["the", "a", "an", "and", "of", "for", "in", "on", "to", "with", "is", "are", "what", "why", "how"]);
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w));
}

const NICHE_ANGLES: Record<Niche, string[]> = {
  web3: [
    "What it means for builders and holders — not just the price",
    "The on-chain reality behind the headline",
    "Why this matters if you build or invest on Solana",
  ],
  ai: [
    "What actually changed vs what is just marketing",
    "How to use it in a real workflow today",
    "The second-order effects nobody is talking about",
  ],
  tech: [
    "What shipped, what it replaces, and who should care",
    "The trade-offs the launch post skipped",
    "How this changes the workflow for developers",
  ],
  general: [
    "The story behind the headline, in plain English",
    "What changed, why it matters, and what to watch next",
    "The 3 things worth knowing — and the 1 thing to ignore",
  ],
};

const TONE_OPENERS: Record<Tone, string> = {
  educational: "Most people are getting this wrong. Here's the simple version:",
  contrarian: "Everyone is celebrating this. Here's the part they're missing:",
  hype: "This is bigger than people think. Here's why:",
  beginner: "New to this? Here's the 2-minute version, no jargon:",
};

export function buildHashtags(topic: string, niche: Niche): string[] {
  const tags = keywords(topic).slice(0, 3).map((w) => `#${w.replace(/-/g, "")}`);
  const nicheTags: Record<Niche, string[]> = {
    web3: ["#Solana", "#Web3", "#Crypto"],
    ai: ["#AI", "#AIAgents", "#BuildInPublic"],
    tech: ["#Tech", "#Dev", "#BuildInPublic"],
    general: ["#Trending", "#Explained"],
  };
  // Dedupe case-insensitively (#solana vs #Solana).
  const seen = new Set<string>();
  return [...tags, ...nicheTags[niche]]
    .filter((t) => !seen.has(t.toLowerCase()) && (seen.add(t.toLowerCase()), true))
    .slice(0, 6);
}

export function buildChecklist(): string[] {
  return [
    "Read the thread aloud — fix any post over 280 characters (counts are shown).",
    "Open every source link and confirm it says what the thread claims.",
    "Post the hook first, then reply to it with the rest (keeps the thread linked).",
    "Pin the thread for 24h and reply to the first 3 comments yourself.",
    "Repurpose post 1 + the video script as a 60s Reel / Short the same day.",
    "Log what worked (likes, reposts, follows) and reuse the winning hook format.",
  ];
}

export function toMarkdown(r: GenerateResponse): string {
  const lines: string[] = [
    `# ${r.titles[0]}`,
    ``,
    `Topic: ${r.topic} · Niche: ${r.niche} · Tone: ${r.tone} · Angle: ${r.angle}`,
    `Generated: ${r.generatedAt} · Research: ${r.researchLive ? "live sources" : "local only (public APIs unreachable)"} · AI polish: ${r.aiEnhanced ? "yes (OpenAI)" : "no — local drafting engine"}`,
    ``,
    `## X / Twitter thread (${r.thread.length} posts)`,
    ``,
    ...r.thread.flatMap((p) => [`**${p.n} / ${r.thread.length}** — ${p.role} (${p.chars} chars)`, ``, p.text, ``]),
    `Hashtags: ${r.hashtags.join(" ")}`,
    ``,
    `## Video script (${r.script.durationSec}s)`,
    ``,
    ...r.script.beats.flatMap((b) => [`### ${b.time} — ${b.heading}`, ``, b.narration, ``, `On screen: ${b.onScreen}`, ``]),
    `## Sources`,
    ``,
    ...r.sources.map((s) => `- [${s.title}](${s.url}) — ${s.publisher}${s.live ? "" : " (unverified)"}`),
    ``,
    `## Posting checklist`,
    ``,
    ...r.checklist.map((c) => `- [ ] ${c}`),
    ``,
  ];
  return lines.join("\n");
}

/** The local drafting agent: research facts in, thread + script out. */
export function draftContent(input: {
  topic: string;
  niche: Niche;
  tone: Tone;
  facts: string[];
  summary: string;
  sources: Source[];
  researchLive: boolean;
  aiEnhanced: boolean;
  threadLength: number;
}): GenerateResponse {
  const topic = input.topic.trim();
  const short = titleCase(topic.length > 60 ? topic.slice(0, 60) : topic);
  const angle = NICHE_ANGLES[input.niche][topic.length % NICHE_ANGLES[input.niche].length];
  const opener = TONE_OPENERS[input.tone];
  const n = Math.min(Math.max(input.threadLength || 8, 5), 10);
  const total = n;
  // Distinct facts only — never repeat the same sentence across posts.
  const distinctFacts = [...new Set(input.facts.map((f) => f.trim()))].filter(Boolean);
  const factAt = (i: number): string | null => distinctFacts[i] ?? null;

  const genericInsights = [
    `Point 1 — the real shift isn't the headline, it's what changes for users next. ${short} moves the default, not just the news cycle.`,
    `Point 2 — watch incentives, not announcements. Who benefits if this works, and who pays if it doesn't? That tells you if it lasts.`,
    `Point 3 — the second-order effect: once ${short} is normal, the next bottleneck appears somewhere else. That's where the opportunity is.`,
  ];
  const insight = (i: number): string => {
    const f = factAt(i + 1);
    if (f) return i === 0 ? `Why it matters: ${f}` : i === 1 ? `The detail most threads skip: ${f}` : `And the wider picture: ${f}`;
    return genericInsights[i] ?? genericInsights[0];
  };
  const raw: Array<{ role: string; text: string }> = [
    { role: "Hook", text: `${opener} ${short} — ${angle.toLowerCase()}. 🧵 (${total})` },
    {
      role: "Context",
      text: factAt(0)
        ? `First, the facts: ${factAt(0)}`
        : `First, the context: ${short} is trending right now, and the signal is getting buried under hot takes. Here's the signal.`,
    },
    { role: "Insight 1", text: insight(0) },
    { role: "Insight 2", text: insight(1) },
    { role: "Insight 3", text: insight(2) },
    { role: "Nuance", text: `The honest counterpoint: it's early, the data is thin, and most predictions here will be wrong. Don't bet the farm on a headline — verify the sources below.` },
    { role: "Takeaway", text: `My take: ${short} is worth watching if you care about ${input.niche === "web3" ? "Solana and Web3" : input.niche === "ai" ? "AI workflows" : input.niche === "tech" ? "where tech is heading" : "what happens next"}. Ignore the noise, follow the builders.` },
    { role: "CTA", text: `If this helped, follow @0xFaysalAI for one clear breakdown like this every day. What should I research next? 👇` },
  ];
  // Trim / pad to the requested length, always keeping hook + CTA.
  const picked = raw.slice(0, n);
  if (picked.length < n) {
    // n is capped at 10 and raw has 8, so this only fires for n>8; add extra insights.
    while (picked.length < n) {
      picked.splice(picked.length - 1, 0, {
        role: `Insight ${picked.length}`,
        text: `One more angle on ${short}: the people shipping through the hype are the ones to watch — check their repos and releases, not their posts.`,
      });
    }
  }

  const thread: ThreadPost[] = picked.map((p, i) => ({
    n: i + 1,
    text: cap(`${i + 1}/${total} ${p.text}`),
    chars: 0,
    role: p.role,
  }));
  for (const p of thread) p.chars = p.text.length;

  const beats: ScriptBeat[] = [
    { time: "0:00", heading: "Hook", narration: `${opener} ${short}. In the next 60 seconds, you'll know exactly why it matters.`, onScreen: short },
    { time: "0:08", heading: "Context", narration: factAt(0) ?? `${short} is trending — here's the context in one sentence, no hype.`, onScreen: "THE FACTS" },
    { time: "0:22", heading: "Beat 1 — why it matters", narration: factAt(1) ?? "The real shift is what changes for everyday users, not the headline number.", onScreen: "WHY IT MATTERS" },
    { time: "0:38", heading: "Beat 2 — the detail people miss", narration: factAt(2) ?? "Follow the incentives. Who benefits if this works tells you whether it lasts.", onScreen: "THE DETAIL" },
    { time: "0:52", heading: "Beat 3 + honest caveat", narration: "It's early and the data is thin — so verify before you act. Check the sources in the description.", onScreen: "VERIFY FIRST" },
    { time: "1:05", heading: "CTA", narration: "Follow @0xFaysalAI for one clear breakdown every day — and tell me in the comments what I should research next.", onScreen: "FOLLOW + COMMENT" },
  ];

  const titles = [
    `${short}: What Actually Matters (And What Doesn't)`,
    `${short} Explained in 2 Minutes — No Hype`,
    `Everyone's Talking About ${short}. Here's the Truth.`,
  ];

  return {
    topic,
    niche: input.niche,
    tone: input.tone,
    angle,
    summary: input.summary || `No live summary was available for "${topic}" — the draft below is built from the topic and the selected angle, and every source is labelled.`,
    titles,
    thread,
    hashtags: buildHashtags(topic, input.niche),
    script: { durationSec: 75, beats },
    checklist: buildChecklist(),
    sources: input.sources,
    researchLive: input.researchLive,
    aiEnhanced: input.aiEnhanced,
    generatedAt: new Date().toISOString(),
  };
}
