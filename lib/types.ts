export type Niche = "web3" | "ai" | "tech" | "general";
export type Tone = "educational" | "contrarian" | "hype" | "beginner";

export interface Source {
  title: string;
  url: string;
  publisher: string;
  snippet?: string;
  live: boolean;
}

export interface ThreadPost {
  n: number;
  text: string;
  chars: number;
  role: string;
}

export interface ScriptBeat {
  time: string;
  heading: string;
  narration: string;
  onScreen: string;
}

export interface GenerateRequest {
  topic: string;
  niche?: Niche;
  tone?: Tone;
  threadLength?: number;
}

export interface GenerateResponse {
  topic: string;
  niche: Niche;
  tone: Tone;
  angle: string;
  summary: string;
  titles: string[];
  thread: ThreadPost[];
  hashtags: string[];
  script: { durationSec: number; beats: ScriptBeat[] };
  checklist: string[];
  sources: Source[];
  researchLive: boolean;
  aiEnhanced: boolean;
  generatedAt: string;
  error?: string;
}

export interface TrendItem {
  title: string;
  url: string;
  source: "Hacker News" | "CoinGecko";
  score?: number;
  detail?: string;
}

export interface TrendsResponse {
  trends: TrendItem[];
  fetchedAt: string;
  live: boolean;
  error?: string;
}
