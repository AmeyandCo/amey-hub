import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export function extractJson(raw) {
  if (!raw || typeof raw !== "string") throw new Error("Empty response");
  let t = raw.replace(/```(?:json)?/g, "").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error(`No JSON braces in: ${raw.slice(0, 200)}`);
  t = t.slice(a, b + 1);
  try { return JSON.parse(t); } catch (e1) {
    let cleaned = t
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/,(\s*[}\]])/g, "$1")
      .replace(/[\u0000-\u001F]+/g, (m) => m.replace(/[\n\r\t]/g, " "));
    try { return JSON.parse(cleaned); } catch (e2) {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) { try { return JSON.parse(match[0]); } catch {} }
      throw new Error(`Invalid JSON: ${e2.message}`);
    }
  }
}

export async function callClaude({ prompt, model = "claude-sonnet-4-20250514", maxTokens = 2500, useSearch = false }) {
  const body = {
    model,
    max_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  };
  if (useSearch) {
    body.tools = [{ type: "web_search_20250305", name: "web_search" }];
  }

  const response = await client.messages.create(body);

  const textParts = response.content
    .filter((b) => b && b.type === "text" && typeof b.text === "string")
    .map((b) => b.text);
  const combined = textParts.join("\n").trim();
  if (!combined) throw new Error("No text content in response");
  return combined;
}
