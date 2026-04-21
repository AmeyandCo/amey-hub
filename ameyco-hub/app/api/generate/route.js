import { NextResponse } from "next/server";
import { callClaude, extractJson } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, clients = [], studios = [], publications = [], existingTitles = [], clientId, item, streamClientId } = body;

    const today = new Date().toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    const clientListForPrompt = clients
      .map((c) => `- ${c.id}: ${c.name} — ${c.context}`)
      .join("\n");

    let prompt, useSearch = false, maxTokens = 3000;

    if (action === "ideas") {
      const client = clients.find((c) => c.id === streamClientId);
      if (!client) return NextResponse.json({ error: "Client not found" }, { status: 400 });

      prompt = `You are Will's AI creative director at Amey&Co graphic design studio. Generate sellable ideas for this client.

CLIENT: ${client.name}
CONTEXT: ${client.context}
LENS: ${client.lens}
TODAY: ${today}

Generate 3 specific, actionable, sellable ideas. Each tied to a real current moment (calendar date, trend, AI capability, gap).

${existingTitles.length ? `AVOID duplicating: ${existingTitles.join(", ")}\n` : ""}

CRITICAL: Respond with ONLY raw JSON. No markdown fences. Plain ASCII quotes. Start with { end with }.

{"ideas":[{"title":"max 8 words","hook":"one sentence","deliverable":"2-3 sentences","pitch":"2 sentences for an email"}]}`;
      maxTokens = 1800;
    }

    else if (action === "news") {
      useSearch = true;
      prompt = `You are a research assistant for Will at Amey&Co design studio. Use web search to find 8 of the most important AI advancements, tool releases, or industry developments from the past 2-3 weeks that a graphic designer should know about to sell new services to clients.

Focus on: new AI image/video/design tools (Midjourney, Runway, Firefly, Sora, Veo, Flux, Ideogram), model releases affecting creative work (GPT, Claude, Gemini), agency/brand AI adoption case studies, techniques that compress billable time, pricing/access changes.

Today: ${today}. Prioritise items that feel genuinely recent and sellable over hype pieces.

For EACH item, tag which of Will's clients it's most relevant to (1-3 client IDs, or empty array if general):
${clientListForPrompt}

CRITICAL OUTPUT RULES: Respond with ONLY raw JSON. Start with { end with }. No markdown fences. Plain ASCII quotes only. Include the real source URL when you have one.

{"items":[{"headline":"...","summary":"2-3 sentences","why_it_matters":"one sentence","source":"Publication","url":"Full URL","category":"TOOLS | MODELS | INDUSTRY | TECHNIQUE","clients":["clientId"]}]}`;
      maxTokens = 4000;
    }

    else if (action === "trends") {
      useSearch = true;
      const pubList = publications.length > 0 ? publications.join(", ") : "It's Nice That, Creative Review, Brand New, Dezeen";
      prompt = `You are a design trend analyst for Will at Amey&Co. Use web search to scan these publications Will reads: ${pubList}.

Find 8 genuinely current design trends — recent coverage, named examples. Mix typography, colour, style, motion, print, branding. Give concrete trends (not vague categories). Prioritise work applicable to commercial client projects.

Today: ${today}.

For EACH trend, tag which of Will's clients it's most relevant to:
${clientListForPrompt}

CRITICAL OUTPUT RULES: Respond with ONLY raw JSON. Start with { end with }. No markdown fences. Plain ASCII quotes only. Include real source URL when you have one.

{"items":[{"name":"...","category":"TYPOGRAPHY | COLOUR | STYLE | MOTION | PRINT | BRAND","summary":"2-3 sentences","example":"concrete recent example with named designer/brand","application":"one sentence on how Will could apply this","source":"Publication","url":"Full URL","clients":["clientId"]}]}`;
      maxTokens = 4000;
    }

    else if (action === "inspo") {
      useSearch = true;
      const pubList = publications.length > 0 ? publications.join(", ") : "It's Nice That, Creative Review";
      prompt = `You are a creative scout for Will at Amey&Co. Use web search to find 8 pieces of recent notable design work (past 1-3 months).

Draw from TWO kinds of sources:
1. STUDIOS Will watches — check their recent work: ${studios.join(", ")}
2. PUBLICATIONS Will reads — check what they've featured: ${pubList}

Give Will a MIX: some from named studios, some from the wider publication lens (smaller studios, independent designers, student work, campaigns). Goal: breadth of inspiration, not just the big names.

Today: ${today}. Focus on named projects with named designers/studios.

For EACH piece, tag which of Will's clients it's most relevant to as inspiration:
${clientListForPrompt}

CRITICAL OUTPUT RULES: Respond with ONLY raw JSON. Start with { end with }. No markdown fences. Plain ASCII quotes only. Include real source URL when you have one.

{"items":[{"studio":"Studio or designer name","project":"Project or client","summary":"2-3 sentences","takeaway":"one sentence on what Will could learn","category":"BRANDING | CAMPAIGN | IDENTITY | PACKAGING | MOTION | EDITORIAL","source":"Publication","url":"Full URL","clients":["clientId"]}]}`;
      maxTokens = 4000;
    }

    else if (action === "pitch") {
      const client = clients.find((c) => c.id === clientId);
      if (!client) return NextResponse.json({ error: "Client not found" }, { status: 400 });
      if (!item) return NextResponse.json({ error: "Item not provided" }, { status: 400 });

      let source = "";
      if (item.type === "news") source = `AI news: ${item.title}. ${item.summary} Why it matters: ${item.why_it_matters}`;
      else if (item.type === "trend") source = `Design trend: ${item.title}. ${item.summary} Example: ${item.example}. Application: ${item.application}`;
      else if (item.type === "inspo") source = `Inspiration from ${item.studio}: ${item.project}. ${item.summary} Takeaway: ${item.takeaway}`;
      else if (item.type === "idea") source = `Existing idea: ${item.title}. ${item.hook} Deliverable: ${item.deliverable}`;

      prompt = `You are Will's AI creative director at Amey&Co. Turn this into a pitch for a specific client.

SOURCE: ${source}
TARGET CLIENT: ${client.name}
CLIENT CONTEXT: ${client.context}
CLIENT LENS: ${client.lens}

Tailor to the client. If the fit is weak, acknowledge and suggest a better angle.

CRITICAL: Respond with ONLY raw JSON. No markdown fences. Plain ASCII quotes.

{"title":"max 8 words","angle":"one sentence why this fits","deliverable":"2-3 sentences","email":"Subject: ...\\n\\n3-5 short paragraphs. Friendly, warm, confident. Sign off as Will."}`;
      maxTokens = 1800;
    }

    else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const raw = await callClaude({ prompt, useSearch, maxTokens });
    const parsed = extractJson(raw);
    return NextResponse.json({ ok: true, data: parsed });

  } catch (error) {
    console.error("Generate error:", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Unknown error" },
      { status: 500 }
    );
  }
}
