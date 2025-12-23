// @ts-nocheck

import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type QaAnswer = {
  questionId: string;
  questionText: string;
  answerText: string;
};

type IncomingSession = {
  id: string;
  personaLabel?: string | null;
  personaId?: string | null;
  createdAt?: string | null;
  answers?: QaAnswer[];
};

type InsightsResponse = {
  highLevelSummary: string;
  personaPatterns: {
    personaRole: string;
    summary: string;
  }[];
  topThemes: {
    theme: string;
    description: string;
  }[];
  recommendedNextSteps: string[];
};

export default async function handler(req: any, res: any) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      message:
        "POST { projectName?, sessions: IncomingSession[] } to generate AI-powered research insights (summary, patterns, next steps).",
      hasOpenAIApiKey: Boolean(process.env.OPENAI_API_KEY),
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error:
        "Missing OPENAI_API_KEY. Please set it in your Vercel project environment variables.",
    });
  }

  try {
    const body = req.body || {};
    const projectName: string | undefined = body.projectName || undefined;
    const sessions: IncomingSession[] = Array.isArray(body.sessions)
      ? body.sessions
      : [];

    if (!sessions.length) {
      return res.status(400).json({
        error:
          "No sessions provided. Send { projectName?, sessions: IncomingSession[] } in the request body.",
      });
    }

    const normalizeString = (val: any): string =>
      typeof val === "string" ? val : val == null ? "" : String(val);

    const trimAnswer = (text: string, maxLen = 600): string => {
      if (!text) return "";
      if (text.length <= maxLen) return text;
      return text.slice(0, maxLen) + "…";
    };

    const safeSessions = sessions.map((s) => ({
      id: normalizeString(s.id),
      personaLabel: normalizeString(
        s.personaLabel ?? s.personaId ?? "Unassigned persona"
      ),
      personaId: s.personaId ?? null,
      createdAt: normalizeString(s.createdAt ?? ""),
      answers: Array.isArray(s.answers)
        ? s.answers.map((a) => ({
            questionId: normalizeString(a.questionId),
            questionText: normalizeString(a.questionText),
            answerText: trimAnswer(normalizeString(a.answerText)),
          }))
        : [],
    }));

    const systemPrompt = `
You are a UX research insights co-pilot.

The user will send you a JSON object with:
- projectName (optional)
- sessions: a list of interview sessions, each with:
  - id
  - personaLabel (role or segment name for the participant)
  - personaId (optional)
  - createdAt (string date)
  - answers: a list of Q&A pairs with:
    - questionId
    - questionText
    - answerText

Each answer is a free-text response captured during moderated or unmoderated interviews.

Your job is to:
1. Provide a concise HIGH-LEVEL SUMMARY of what the research sessions collectively reveal about this project.
2. Identify PERSONA PATTERNS (how different personas / roles are experiencing things similarly or differently). It's OK to reuse personaLabel values in your output.
3. Identify TOP THEMES across all answers (recurring ideas such as "reporting friction", "tool fragmentation", "handoff gaps").
4. Suggest 3–5 RECOMMENDED NEXT STEPS for the research + product (for example, follow-up studies, design directions, prototypes to build, flows to map, or stakeholder conversations).

Important:
- Use clear, non-jargony language.
- Assume the output may be pasted directly into a research debrief doc or slide.
- Be honest about uncertainty: if there are only a few sessions, note that the trends are directional, not statistically representative.
- Do NOT include any explanations outside of JSON.

Respond with ONLY valid JSON of this shape:

{
  "highLevelSummary": "short paragraph",
  "personaPatterns": [
    {
      "personaRole": "string",
      "summary": "one or two sentences describing what stands out for this persona across sessions"
    }
  ],
  "topThemes": [
    {
      "theme": "short theme name",
      "description": "one or two sentences describing the theme"
    }
  ],
  "recommendedNextSteps": [
    "short, action-oriented recommendation",
    "another recommendation"
  ]
}
`.trim();

    const userPrompt = {
      projectName: projectName ?? null,
      sessions: safeSessions,
    };

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(userPrompt) },
      ],
      temperature: 0,
    });

    const rawContent = completion.choices[0]?.message?.content ?? "{}";

    let parsed: InsightsResponse;
    try {
      parsed = JSON.parse(rawContent as string) as InsightsResponse;
    } catch (err) {
      console.error("Failed to parse insights JSON:", rawContent);
      return res.status(500).json({
        error: "Failed to parse AI response for insights",
        raw: rawContent,
      });
    }

    // Guard rails: make sure arrays exist
    if (!Array.isArray(parsed.personaPatterns)) {
      parsed.personaPatterns = [];
    }
    if (!Array.isArray(parsed.topThemes)) {
      parsed.topThemes = [];
    }
    if (!Array.isArray(parsed.recommendedNextSteps)) {
      parsed.recommendedNextSteps = [];
    }

    return res.status(200).json(parsed);
  } catch (error: any) {
    console.error("Error in /api/insights-summary:", error);
    return res.status(500).json({
      error: "Error generating AI insights",
      details: error?.message ?? String(error),
    });
  }
}
