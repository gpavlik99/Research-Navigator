// api/live-suggest.ts
// Accepts a rolling transcript and research context and returns suggested next questions.

// @ts-nocheck

import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export default async function handler(req: any, res: any) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      message:
        "POST { transcript, context } to receive suggested follow-up questions.",
      hasOpenAIApiKey: Boolean(process.env.OPENAI_API_KEY),
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      ok: false,
      error: "Missing OPENAI_API_KEY",
      details:
        "Set OPENAI_API_KEY in your Vercel project environment variables.",
    });
  }

  try {
    const { transcript, context } = req.body || {};

    if (!transcript || typeof transcript !== "string") {
      return res.status(400).json({
        ok: false,
        error: "Missing transcript",
        details: "Provide a transcript string.",
      });
    }

    const safeContext = context && typeof context === "object" ? context : {};

    const systemPrompt = `
You are a user-research interview copilot running in *live mode*.

Input:
- A rolling transcript (what the participant and interviewer just said)
- Context about the research study (project goals, persona info, must-cover topics)

Your job:
1) Suggest 3-6 high-quality next questions for the interviewer to ask.
2) Questions must be short, neutral, and open-ended.
3) Avoid leading questions.
4) Prefer questions that help qualify the lead and understand maturity/pain points.

Return ONLY valid JSON with this shape:
{
  "suggestions": [
    {"text":"...", "reason":"...", "tags":["maturity","process","tools"]}
  ]
}

Notes:
- If the transcript is too thin, ask a broad clarifying question.
- Keep "reason" to one sentence.
`.trim();

    const userPayload = {
      transcript,
      context: {
        projectName: safeContext.projectName || undefined,
        projectGoals: safeContext.projectGoals || undefined,
        personaName: safeContext.personaName || undefined,
        personaSummary: safeContext.personaSummary || undefined,
        mustCover: safeContext.mustCover || undefined,
      },
    };

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
      temperature: 0.2,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return res.status(500).json({
        ok: false,
        error: "Failed to parse AI response",
        details: raw,
      });
    }

    if (!parsed || !Array.isArray(parsed.suggestions)) {
      parsed = { suggestions: [] };
    }

    // Normalize: ensure stable keys.
    parsed.suggestions = parsed.suggestions
      .filter((s: any) => s && typeof s.text === "string")
      .slice(0, 8)
      .map((s: any) => ({
        text: String(s.text).trim(),
        reason: typeof s.reason === "string" ? s.reason.trim() : "",
        tags: Array.isArray(s.tags) ? s.tags.slice(0, 6) : [],
      }))
      .filter((s: any) => s.text.length > 0);

    return res.status(200).json({ ok: true, ...parsed });
  } catch (e: any) {
    console.error("[api/live-suggest] error", e);
    return res.status(500).json({
      ok: false,
      error: "Failed to generate live suggestions",
      details: e?.message ?? String(e),
    });
  }
}
