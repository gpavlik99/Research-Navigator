// @ts-nocheck

import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type Question = {
  id: string;
  text: string;
  topic: string;
  helper?: string;
};

export default async function handler(req: any, res: any) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      message:
        "POST { objectives, mustCoverTopics } to generate a custom interview timeline.",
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
    const { objectives, mustCoverTopics } = req.body || {};

    if (!objectives && (!mustCoverTopics || mustCoverTopics.length === 0)) {
      return res.status(400).json({
        error:
          "Please provide objectives and/or mustCoverTopics to generate a timeline.",
      });
    }

    const systemPrompt = `
You are a UX research interview planner.

The user will give you:
- Interview OBJECTIVES (what they want to learn)
- MUST-COVER TOPICS (things that must be discussed)

Your job:
- Design a semi-structured interview timeline of 8–12 questions.
- Each question should have:
  - "id": a short slug-like ID (e.g., "context_role", "current_workflow")
  - "topic": a short label like "Context", "Goals", "Workflow", "Pain points", "Impact", "Future state"
  - "text": the exact question to ask out loud
  - "helper": a short note for the researcher about what to listen for or how to probe

Important:
- Start with warm-up / context.
- Move into goals and current process.
- Then dig into pain points, impact, and any must-cover topics.
- End with future state / closing questions.
- Use clear, conversational language.
- Do NOT include any intro text or explanation outside the JSON.

Output:
Return ONLY valid JSON with this shape:

{
  "questions": [
    {
      "id": "context_role",
      "topic": "Context",
      "text": "To start, can you tell me a bit about your role and what a typical day looks like?",
      "helper": "Listen for responsibilities, tools they use, and how close they are to the process you're studying."
    }
  ]
}
`.trim();

    const userPrompt = {
      objectives: objectives || "",
      mustCoverTopics: mustCoverTopics || [],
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

    let parsed: { questions: Question[] };
    try {
      parsed = JSON.parse(rawContent as string) as { questions: Question[] };
    } catch (err) {
      console.error("Failed to parse generate-timeline JSON:", rawContent);
      return res.status(500).json({
        error: "Failed to parse AI response for timeline",
        raw: rawContent,
      });
    }

    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return res.status(500).json({
        error: "AI did not return any questions",
        raw: parsed,
      });
    }

    return res.status(200).json({
      questions: parsed.questions,
    });
  } catch (error: any) {
    console.error("Error in /api/generate-timeline:", error);
    return res.status(500).json({
      error: "Error generating custom timeline",
      details: error?.message ?? String(error),
    });
  }
}
