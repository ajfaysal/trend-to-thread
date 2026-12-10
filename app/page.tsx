"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { toMarkdown } from "@/lib/agent";
import type { GenerateResponse, Niche, Tone, TrendItem, TrendsResponse } from "@/lib/types";

type Status = "idle" | "loading" | "error" | "success";

const EXAMPLES = ["Solana", "AI agents", "Bitcoin ETF"];
const NICHES: Array<{ id: Niche; label: string }> = [
  { id: "web3", label: "Web3 / Solana" },
  { id: "ai", label: "AI" },
  { id: "tech", label: "Tech" },
  { id: "general", label: "General" },
];
const TONES: Array<{ id: Tone; label: string }> = [
  { id: "educational", label: "Educational" },
  { id: "contrarian", label: "Contrarian" },
  { id: "hype", label: "Hype" },
  { id: "beginner", label: "Beginner-friendly" },
];

async function copyText(text: string, setCopied: (v: string | null) => void, key: string) {
  try {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  } catch {
    setCopied(null);
  }
}

export default function Home() {
  const [topic, setTopic] = useState("");
  const [niche, setNiche] = useState<Niche>("web3");
  const [tone, setTone] = useState<Tone>("educational");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [trendsLive, setTrendsLive] = useState(false);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/trends");
        const data = (await res.json()) as TrendsResponse;
        setTrends(data.trends ?? []);
        setTrendsLive(Boolean(data.live));
      } catch {
        setTrends([]);
      } finally {
        setTrendsLoading(false);
      }
    })();
  }, []);

  async function generate(value: string) {
    const q = value.trim();
    if (!q) {
      setStatus("error");
      setError("Enter a topic, or pick one from the live trends below.");
      return;
    }
    setStatus("loading");
    setError(null);
    setResult(null);
    setChecked({});
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: q, niche, tone, threadLength: 8 }),
      });
      const data = (await res.json()) as GenerateResponse;
      if (!res.ok || !data.thread) {
        setStatus("error");
        setError(data.error ?? `Generation failed (HTTP ${res.status}). Please try again.`);
        return;
      }
      setResult(data);
      setStatus("success");
    } catch {
      setStatus("error");
      setError("Could not reach the agent API. Check the app server is running, then try again.");
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void generate(topic);
  }

  function downloadMarkdown() {
    if (!result) return;
    const blob = new Blob([toMarkdown(result)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thread-${result.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const threadText = result ? result.thread.map((p) => p.text).join("\n\n") : "";

  return (
    <div className="space-y-6">
      <section className="max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Trending topic in. Thread + video script out.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
          The agent researches a live topic (Wikipedia + Hacker News, no API key),
          picks an angle for your niche, and drafts an 8-post X thread and a 75-second
          video script — with real sources and a posting checklist. Verify the sources,
          then post.
        </p>
      </section>

      <section aria-label="Generate" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="topic" className="text-sm font-semibold text-white">Topic</label>
            <input
              id="topic" type="text" value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Solana, AI agents, Bitcoin ETF…"
              autoComplete="off" spellCheck={false} disabled={status === "loading"}
              className="mt-2 h-12 w-full rounded-xl border border-ink-600 bg-ink-950 px-4 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-60"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="niche" className="text-sm font-semibold text-white">Niche</label>
              <select id="niche" value={niche} onChange={(e) => setNiche(e.target.value as Niche)} disabled={status === "loading"}
                className="mt-2 h-11 w-full rounded-xl border border-ink-600 bg-ink-950 px-3 text-sm text-white focus:border-accent focus:outline-none">
                {NICHES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tone" className="text-sm font-semibold text-white">Tone</label>
              <select id="tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)} disabled={status === "loading"}
                className="mt-2 h-11 w-full rounded-xl border border-ink-600 bg-ink-950 px-3 text-sm text-white focus:border-accent focus:outline-none">
                {TONES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" disabled={status === "loading"}
            className="h-12 w-full rounded-xl bg-accent px-6 text-sm font-bold text-ink-950 transition hover:bg-accent-dim hover:text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
            {status === "loading" ? "Researching & drafting…" : "Generate thread + script"}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>Try:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => { setTopic(ex); void generate(ex); }} disabled={status === "loading"}
              className="rounded-full border border-ink-600 bg-ink-800 px-3 py-1 font-medium text-slate-200 transition hover:border-accent hover:text-accent disabled:opacity-60">{ex}</button>
          ))}
        </div>
      </section>

      <section aria-label="Live trends" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white">Live trending right now</h2>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${trendsLive ? "bg-accent/15 text-accent" : "bg-amber-500/15 text-amber-300"}`}>
            {trendsLoading ? "Loading…" : trendsLive ? "● Live — Hacker News + CoinGecko" : "○ Fallback topics (live APIs unreachable)"}
          </span>
        </div>
        {trendsLoading ? (
          <p className="mt-3 text-sm text-slate-400">Fetching live trends…</p>
        ) : trends.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">Trends unavailable right now — type a topic above instead.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {trends.map((t) => (
              <li key={t.url + t.title} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <button type="button" disabled={status === "loading"}
                  onClick={() => { setTopic(t.title); void generate(t.title); }}
                  className="text-left font-medium text-slate-100 underline-offset-2 hover:text-accent hover:underline disabled:opacity-60">
                  {t.title}
                </button>
                <span className="text-xs text-slate-500">{t.source}{t.score ? ` · ${t.score} points` : ""}{t.detail ? ` · ${t.detail}` : ""}</span>
                <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent underline-offset-2 hover:underline">source ↗</a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">Click a trend to generate its thread. Trends come from the free Hacker News and CoinGecko public APIs — no key.</p>
      </section>

      {status === "error" && error && (
        <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4">
          <p className="text-sm font-semibold text-red-300">Couldn&apos;t generate</p>
          <p className="mt-1 text-sm text-red-100/90">{error}</p>
        </div>
      )}

      {status === "loading" && (
        <div aria-label="Loading" className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl bg-ink-800/60" />
          <div className="h-64 animate-pulse rounded-2xl bg-ink-800/60" />
          <p className="text-center text-sm text-slate-400">Researching live sources, then drafting your thread and script…</p>
        </div>
      )}

      {status === "success" && result && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">{result.titles[0]}</h2>
                <p className="mt-1 text-sm text-slate-400">Angle: {result.angle} · Tone: {result.tone} · Niche: {result.niche}</p>
                <p className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-medium ${result.researchLive ? "bg-accent/15 text-accent" : "bg-amber-500/15 text-amber-300"}`}>
                    {result.researchLive ? "Research: live sources" : "Research: local only — public APIs unreachable"}
                  </span>
                  <span className="rounded-full bg-ink-800 px-2.5 py-1 font-medium text-slate-300">
                    {result.aiEnhanced ? "AI polish: OpenAI" : "AI polish: off — local drafting engine"}
                  </span>
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => void copyText(threadText, setCopied, "thread")}
                  className="rounded-xl border border-ink-600 bg-ink-800 px-4 py-2 text-xs font-bold text-white hover:border-accent">
                  {copied === "thread" ? "Copied ✓" : "Copy thread"}
                </button>
                <button type="button" onClick={downloadMarkdown}
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-bold text-ink-950 hover:bg-accent-dim hover:text-white">Download .md</button>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">{result.summary}</p>
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Title options</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
                {result.titles.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <p className="mt-3 text-sm text-accent">{result.hashtags.join(" ")}</p>
            </div>
          </section>

          <section aria-label="Thread" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
            <h2 className="text-sm font-bold text-white">X / Twitter thread — {result.thread.length} posts</h2>
            <div className="mt-3 space-y-3">
              {result.thread.map((p) => (
                <article key={p.n} className="rounded-xl border border-ink-700 bg-ink-950 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span><span className="font-bold text-slate-200">{p.n}/{result.thread.length}</span> · {p.role}</span>
                    <span className={p.chars > 280 ? "font-bold text-red-300" : ""}>{p.chars}/280</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-100">{p.text}</p>
                  <button type="button" onClick={() => void copyText(p.text, setCopied, `post-${p.n}`)}
                    className="mt-2 text-xs font-medium text-accent hover:underline">{copied === `post-${p.n}` ? "Copied ✓" : "Copy post"}</button>
                </article>
              ))}
            </div>
          </section>

          <section aria-label="Video script" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
            <h2 className="text-sm font-bold text-white">Video script — {result.script.durationSec} seconds</h2>
            <div className="mt-3 space-y-3">
              {result.script.beats.map((b) => (
                <div key={b.time} className="rounded-xl border border-ink-700 bg-ink-950 p-4">
                  <p className="text-xs font-bold text-accent">{b.time} · {b.heading}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-100">{b.narration}</p>
                  <p className="mt-1 text-xs text-slate-500">On screen: {b.onScreen}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section aria-label="Sources" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
              <h2 className="text-sm font-bold text-white">Sources {result.sources.length === 0 && "(none returned — verify the topic yourself before posting)"}</h2>
              <ul className="mt-3 space-y-2">
                {result.sources.map((s) => (
                  <li key={s.url} className="text-sm">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-100 underline-offset-2 hover:text-accent hover:underline">{s.title}</a>
                    <span className="text-slate-500"> — {s.publisher}{s.snippet ? ` · ${s.snippet}` : ""}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-label="Posting checklist" className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
              <h2 className="text-sm font-bold text-white">Posting checklist</h2>
              <ul className="mt-3 space-y-2">
                {result.checklist.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <input type="checkbox" checked={Boolean(checked[i])} onChange={() => setChecked((prev) => ({ ...prev, [i]: !prev[i] }))}
                      className="mt-0.5 h-4 w-4 accent-emerald-400" aria-label={c} />
                    <span className={checked[i] ? "text-slate-500 line-through" : ""}>{c}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {status === "idle" && (
        <p className="rounded-2xl border border-dashed border-ink-600 bg-ink-900/40 px-5 py-6 text-center text-sm text-slate-500">
          Your thread and video script will appear here after you generate one.
        </p>
      )}
    </div>
  );
}
