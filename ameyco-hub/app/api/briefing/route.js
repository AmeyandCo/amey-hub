import { NextResponse } from "next/server";
import { callClaude, extractJson } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  try {
    const body = await request.json();
    const { clients = [] } = body;

    const today = new Date().toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    const clientListForPrompt = clients
      .map((c) => `- ${c.id}: ${c.name} — ${c.context}`)
      .join("\n");

    const prompt = `You are Will's morning briefing assistant. Will owns Amey&Co design studio. Today is ${today}.

His clients (use these IDs for "for_client"):
${clientListForPrompt}

Use web search to research today's creative/AI/design news, then produce a briefing.

Cover:
1. headline — single biggest creative/AI/design story in the last 24-48h (one punchy sentence)
2. today_matters — array of 2-3 strings: calendar moments genuinely relevant to his clients this week
3. one_big_idea — object with title, for_client (one of the client IDs above), and pitch (2 sentences)
4. one_trend — object with name and note (2 sentences with concrete named example)
5. quick_wins — array of exactly 3 short 15-min actionable tasks

Use today's date to ground calendar moments. Crisp chief-of-staff tone. No waffle.

CRITICAL OUTPUT RULES:
- Respond with ONLY raw JSON. Start with { end with }.
- No markdown fences, no preamble.
- Plain ASCII quotes (") only.
- No newlines or tabs inside string values.
- Keep all string values under 400 characters.

{"briefing":{"headline":"...","today_matters":["...","..."],"one_big_idea":{"title":"...","for_client":"clientId","pitch":"..."},"one_trend":{"name":"...","note":"..."},"quick_wins":["...","...","..."]}}`;

    // Try Opus first (smarter briefing), fall back to Sonnet if it fails
    let raw;
    try {
      raw = await callClaude({
        prompt,
        model: "claude-opus-4-6",
        maxTokens: 3500,
        useSearch: true,
      });
    } catch (opusErr) {
      console.warn("Opus briefing failed, falling back to Sonnet:", opusErr.message);
      raw = await callClaude({
        prompt,
        model: "claude-sonnet-4-20250514",
        maxTokens: 3500,
        useSearch: true,
      });
    }

    const parsed = extractJson(raw);
    if (!parsed.briefing) throw new Error("Response missing briefing object");

    return NextResponse.json({ ok: true, data: parsed });

  } catch (error) {
    console.error("Briefing error:", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Unknown error" },
      { status: 500 }
    );
  }
}
