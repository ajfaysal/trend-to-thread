import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trend-to-Thread — AI Content Agent",
  description:
    "Research a live trending topic and get a ready-to-post X/Twitter thread plus a short video script, with real sources. No API key needed.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink-950 font-sans text-slate-200 antialiased">
        <div className="flex min-h-screen flex-col">
          <header className="border-b border-ink-700/60 bg-ink-900/80 backdrop-blur">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div aria-hidden className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-mono text-lg font-bold text-ink-950">🧵</div>
                <div>
                  <p className="text-base font-bold leading-tight tracking-tight text-white sm:text-lg">Trend-to-Thread</p>
                  <p className="text-xs leading-tight text-slate-400">AI content agent — trending topic → thread + video script</p>
                </div>
              </div>
              <a href="https://github.com/ajfaysal" target="_blank" rel="noopener noreferrer" className="hidden rounded-full border border-ink-600 bg-ink-800 px-3 py-1 text-xs font-medium text-slate-300 hover:border-accent hover:text-accent sm:inline-block">@ajfaysal · @0xFaysalAI</a>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
          <footer className="border-t border-ink-700/60 bg-ink-900/60">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>Trend-to-Thread — a showcase project by MD Faysal Howlader (ajfaysal). Drafts are generated locally; verify every source before posting.</p>
              <p>Live data: Wikipedia · Hacker News · CoinGecko (no keys)</p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
