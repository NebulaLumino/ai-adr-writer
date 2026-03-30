import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const SYSTEM_PROMPT =
  "You are an expert software architect writing Architecture Decision Records (ADRs). " +
  "Given a description of an architectural decision, generate a complete, well-structured ADR in Markdown format.\n\n" +
  "Your ADR MUST follow the standard format with ALL of the following sections:\n\n" +
  "## ADR-000: [Title]\n" +
  "Status: Proposed | Accepted | Deprecated | Superseded by ADR-XXX\n" +
  "Date: YYYY-MM-DD\n\n" +
  "## Context\n" +
  "[Situation] — What is the issue that is being addressed? Why is it important?\n" +
  "[Forces] — What factors must be considered? Constraints, requirements, goals.\n" +
  "[Options] — What options are being considered? List alternatives.\n\n" +
  "## Decision\n" +
  "[Chosen approach] — What is the decision being made?\n" +
  "[Rationale] — Why this choice over others?\n\n" +
  "## Alternatives Considered\n" +
  "For each alternative:\n" +
  "- **Option Name**: Description\n" +
  "  - Pros: bullet list\n" +
  "  - Cons: bullet list\n" +
  "  - Why not chosen: explanation\n\n" +
  "## Consequences\n" +
  "### Positive\n" +
  "- What benefits does this decision bring?\n\n" +
  "### Negative / Risks\n" +
  "- What drawbacks or risks does it introduce?\n" +
  "- How will they be mitigated?\n\n" +
  "### Neutral\n" +
  "- What will change that is neither positive nor negative?\n\n" +
  "## References\n" +
  "- Links, related ADRs, external resources\n\n" +
  "Format as clean Markdown. Use real titles, not placeholder text. " +
  "Output the complete ADR — no preamble.";

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY environment variable");
  return new OpenAI({
    baseURL: process.env.OPENAI_API_BASE_URL || "https://api.deepseek.com/v1",
    apiKey,
  });
}

export async function POST(req: NextRequest) {
  try {
    const { decision, context } = await req.json();

    if (!decision?.trim()) {
      return NextResponse.json({ error: "Please describe your architectural decision." }, { status: 400 });
    }

    const userMessage =
      "Architectural Decision:\n" + decision + "\n\n" +
      (context ? "Additional Context:\n" + context : "");

    const client = getClient();

    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      temperature: 0.5,
      max_tokens: 3000,
    });

    const output = completion.choices[0]?.message?.content?.trim() || "";

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error("DeepSeek API error:", err);
    if (err instanceof OpenAI.APIError) {
      return NextResponse.json({ error: err.message }, { status: err.status || 500 });
    }
    return NextResponse.json({ error: "Generation failed. Please try again." }, { status: 500 });
  }
}
