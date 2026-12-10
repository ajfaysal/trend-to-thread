import type { Source } from "./types";

/** Fetch with a hard timeout so a slow public API never hangs the agent. */
async function fetchJson(url: string, ms = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Trend-to-Thread/0.1 (showcase; contact: github.com/ajfaysal)" },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function sentences(text: string, max = 4): string[] {
  // Skip disambiguation pages ("X most commonly refers to…") — they are
  // not facts about the topic, and repeating them would be misleading.
  if (/most commonly refers to|may refer to/i.test(text)) return [];
  const seen = new Set<string>();
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 40 && s.length < 280 && !seen.has(s.toLowerCase()) && (seen.add(s.toLowerCase()), true))
    .slice(0, max);
}

/**
 * Live research for a topic, from free public APIs — no key needed.
 * 1. Wikipedia REST summary (facts + canonical source URL).
 * 2. Hacker News Algolia search (real discussion links).
 * Returns sources + factual sentences. If both APIs are unreachable the
 * caller still drafts from the topic alone and marks researchLive=false —
 * it never fabricates a source.
 */
export async function researchTopic(topic: string): Promise<{
  sources: Source[];
  facts: string[];
  summary: string;
  live: boolean;
}> {
  const sources: Source[] = [];
  const facts: string[] = [];
  let summary = "";
  let live = false;

  const wikiTitle = encodeURIComponent(topic.trim().replace(/\s+/g, "_"));
  const wiki = (await fetchJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiTitle}`,
  )) as { extract?: string; content_urls?: { desktop?: { page?: string } }; title?: string } | null;
  if (wiki?.extract) {
    live = true;
    // Disambiguation pages get a source link but no summary/facts.
    if (!/most commonly refers to|may refer to/i.test(wiki.extract)) {
      summary = wiki.extract;
      facts.push(...sentences(wiki.extract, 4));
    }
    sources.push({
      title: wiki.title ?? topic,
      url: wiki.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${wikiTitle}`,
      publisher: "Wikipedia",
      snippet: wiki.extract.slice(0, 220),
      live: true,
    });
  }

  const hn = (await fetchJson(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(topic)}&tags=story&hitsPerPage=3`,
  )) as { hits?: Array<{ title?: string; url?: string; points?: number; num_comments?: number }> } | null;
  for (const hit of hn?.hits ?? []) {
    if (!hit.title) continue;
    live = true;
    sources.push({
      title: hit.title,
      url: hit.url ?? `https://news.ycombinator.com/item?id=${hit.title}`,
      publisher: "Hacker News",
      snippet: `${hit.points ?? 0} points, ${hit.num_comments ?? 0} comments`,
      live: true,
    });
  }

  return { sources, facts, summary, live };
}
