import { NextResponse } from "next/server";
import { draftContent } from "@/lib/agent";
import { polishThread } from "@/lib/llm";
import { researchTopic } from "@/lib/sources";
import type { GenerateRequest, Niche, Tone } from "@/lib/types";

export const dynamic = "force-dynamic";

const NICHES: Niche[] = ["web3", "ai", "tech", "general"];
const TONES: Tone[] = ["educational", "contrarian", "hype", "beginner"];

export async function POST(req: Request) {
  let body: GenerateRequest;
  try {
    body = (await req.json()) as GenerateRequest;
  } catch {
    return NextResponse.json({ error: "Send JSON: { topic, niche?, tone? }" }, { status: 400 });
  }
  const topic = (body.topic ?? "").trim();
  if (!topic) return NextResponse.json({ error: "topic is required." }, { status: 400 });
  if (topic.length > 200) return NextResponse.json({ error: "topic must be under 200 characters." }, { status: 400 });
  const niche: Niche = NICHES.includes(body.niche as Niche) ? (body.niche as Niche) : "general";
  const tone: Tone = TONES.includes(body.tone as Tone) ? (body.tone as Tone) : "educational";

  const research = await researchTopic(topic);
  let result = draftContent({
    topic, niche, tone,
    facts: research.facts, summary: research.summary,
    sources: research.sources, researchLive: research.live,
    aiEnhanced: false, threadLength: body.threadLength ?? 8,
  });

  // Optional polish only when a key is configured; never blocks the local draft.
  const polished = await polishThread(topic, result.thread.map((p) => p.text));
  if (polished) {
    result = {
      ...result,
      aiEnhanced: true,
      thread: result.thread.map((p, i) => ({ ...p, text: polished[i], chars: polished[i].length })),
    };
  }
  return NextResponse.json(result);
}
