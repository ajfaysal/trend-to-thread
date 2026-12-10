/**
 * Optional AI polish pass. Only runs when OPENAI_API_KEY is set in the
 * environment. Without a key this returns null and the caller keeps the
 * local draft — the app never claims an LLM call happened when it did not.
 */
export async function polishThread(
  topic: string,
  thread: string[],
): Promise<string[] | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: ctrl.signal,
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You polish X/Twitter threads. Return the same number of posts, one per line, each under 280 characters. Do not add new factual claims.",
            },
            { role: "user", content: `Topic: ${topic}\n\n${thread.join("\n")}` },
          ],
          temperature: 0.7,
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const lines = (data.choices?.[0]?.message?.content ?? "")
        .split("\n")
        .map((l) => l.replace(/^\d+[.)]\s*/, "").trim())
        .filter(Boolean);
      return lines.length === thread.length ? lines : null;
    } finally {
      clearTimeout(t);
    }
  } catch {
    return null;
  }
}
