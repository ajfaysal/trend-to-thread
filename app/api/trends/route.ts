import { NextResponse } from "next/server";
import type { TrendItem, TrendsResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

async function fetchJson(url: string, ms = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "Trend-to-Thread/0.1" } });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Live trending topics — free public APIs, no key:
 * Hacker News top stories + CoinGecko trending coins.
 * If both are unreachable, returns a clearly-labelled fallback list
 * (live=false) instead of pretending the data is live.
 */
export async function GET(): Promise<NextResponse<TrendsResponse>> {
  const trends: TrendItem[] = [];
  let live = false;

  const ids = (await fetchJson("https://hacker-news.firebaseio.com/v0/topstories.json")) as number[] | null;
  if (Array.isArray(ids)) {
    live = true;
    for (const id of ids.slice(0, 6)) {
      const item = (await fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 5000)) as
        | { title?: string; url?: string; score?: number }
        | null;
      if (item?.title) {
        trends.push({
          title: item.title,
          url: item.url ?? `https://news.ycombinator.com/item?id=${id}`,
          source: "Hacker News",
          score: item.score,
        });
      }
    }
  }

  const cg = (await fetchJson("https://api.coingecko.com/api/v3/search/trending")) as {
    coins?: Array<{ item?: { name?: string; symbol?: string; market_cap_rank?: number } }>;
  } | null;
  for (const c of cg?.coins?.slice(0, 4) ?? []) {
    if (!c.item?.name) continue;
    live = true;
    trends.push({
      title: `${c.item.name} (${c.item.symbol ?? ""})`,
      url: `https://www.coingecko.com/en/coins/${(c.item.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      source: "CoinGecko",
      detail: c.item.market_cap_rank ? `Market-cap rank #${c.item.market_cap_rank}` : undefined,
    });
  }

  if (!live) {
    trends.push(
      { title: "Solana", url: "https://solana.com", source: "CoinGecko", detail: "Fallback topic — live trends unreachable" },
      { title: "AI agents", url: "https://en.wikipedia.org/wiki/AI_agent", source: "Hacker News", detail: "Fallback topic — live trends unreachable" },
      { title: "Bitcoin", url: "https://bitcoin.org", source: "CoinGecko", detail: "Fallback topic — live trends unreachable" },
    );
  }

  return NextResponse.json({ trends, fetchedAt: new Date().toISOString(), live });
}
