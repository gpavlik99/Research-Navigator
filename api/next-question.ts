// @ts-nocheck

import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Light types just for structure – TS is disabled in this file anyway
type Question = {
  id: string;
  text: string;
  topic?: string;
  helper?: string;
};

type Answer = {
  questionId: string;
  text: string;
};

type SessionState = {
  personaId?: string;
  personaSummary?: string;
  studyGoal?: string;
  targetDurationMinutes?: number;
  elapsedMinutes?: number;
  answers: Answer[];
};

type NextQuestionResponse = {
  nextQuestion: {
    questionId: string;
    text: string;
    type: "open" | string;
  } | null;
  alternateSuggestions: {
    questionId: string;
    text: string;
    reason: string;
  }[];
  notesForResearcher: string[];
  followupQuestions: {
    text: string;
    rationale: string;
  }[];
};

export default async function handler(req: any, res: any) {
  // Simple health check for GET requests
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      message:
        "This endpoint is running. To use it, send a POST request with { questionBank, sessionState } in the body.",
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
    const { questionBank, sessionState } = req.body || {};

    if (!questionBank || !sessionState) {
      return res.status(400).json({
        error: "Missing questionBank or sessionState in request body.",
      });
    }

    const systemPrompt = `
You are an advanced user research interview co-pilot.

You get:
- A QUESTION BANK (list of possible questions with IDs and topics)
- A SESSION STATE (answers so far, persona summary, study goal, elapsed time, etc.)

Your job:
1. Pick the **single best next question** to ask from the questionBank.
2. Suggest **2–3 alternative questions** that could also be useful next.
3. Give the researcher **short notes** on how to probe deeper or what to listen for.
4. Suggest **2–4 follow-up questions** they can ask immediately after the participant's answer to deepen the conversation.

Guidelines:
- The interview is semi-structured. You should adapt to what the participant has already said.
- Use the personaSummary and studyGoal when they are provided.
- If the interview is near the end (elapsedMinutes close to targetDurationMinutes), prefer questions that help wrap up and synthesize.
- Follow-up questions should be:
  - Short and conversational.
  - Open-ended (avoid yes/no).
  - Tightly connected to what the participant just said.

IMPORTANT:
- Always respond with **ONLY valid JSON**, no backticks, no comments.
- Use exactly this shape:

{
  "nextQuestion": {
    "questionId": "id-from-questionBank-or-null-if-done",
    "text": "question text (can reuse from bank or slightly rewrite)",
    "type": "open"
  } | null,
  "alternateSuggestions": [
    {
      "questionId": "id-from-questionBank",
      "text": "alternate question text",
      "reason": "why this might be a useful alternative"
    }
  ],
  "notesForResearcher": [
    "short coaching note for the researcher",
    "another short note"
  ],
  "followupQuestions": [
    {
      "text": "A short follow-up question the researcher can ask next",
      "rationale": "Why this follow-up would be helpful"
    }
  ]
}

- If the interview should end, set "nextQuestion" to null and "alternateSuggestions" to an empty array.
- Always include all four top-level keys, even if some arrays are empty.
`.trim();

    const userContent = {
      questionBank: questionBank as Question[],
      sessionState: sessionState as SessionState,
    };

    // Use the Chat Completions API (simple + stable)
    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: JSON.stringify(userContent),
        },
      ],
      temperature: 0,
    });

    const rawContent = completion.choices[0]?.message?.content ?? "{}";
    let parsed: NextQuestionResponse;

    try {
      parsed = JSON.parse(rawContent as string) as NextQuestionResponse;
    } catch (err) {
      console.error("Failed to parse model JSON:", rawContent);
      return res.status(500).json({
        error: "Failed to parse AI response",
        raw: rawContent,
      });
    }

    // Make sure followupQuestions exists even if the model omitted it
    if (!Array.isArray(parsed.followupQuestions)) {
      parsed.followupQuestions = [];
    }

    return res.status(200).json(parsed);
  } catch (error: any) {
    console.error("Error in /api/next-question:", error);
    return res.status(500).json({
      error: "Error generating next question",
      details: error?.message ?? String(error),
    });
  }
}

