// api/sessions-all.ts

import { createClient, PostgrestError } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "[api/sessions-all] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars."
  );
}

// Use `any` to avoid strict type/never issues
const supabaseAdminClient: any =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? (createClient<any>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }) as any)
    : null;

type SessionRow = {
  id: string;
  title: string;
  project_id: string;
  persona_id: string | null;
  created_at: string | null;
};

type SessionAnswerRow = {
  id: string;
  session_id: string;
  question_id: string;
  question_text: string;
  answer_text: string;
  created_at: string | null;
};

export default async function handler(req: any, res: any) {
  try {
    if (!supabaseAdminClient) {
      return res.status(500).json({
        error:
          "Supabase admin client not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      });
    }

    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res.status(405).json({ error: "Method Not Allowed" });
    }

    return await handleGetAllSessions(res, supabaseAdminClient);
  } catch (err: any) {
    console.error("[api/sessions-all] Top-level error:", err);
    return res.status(500).json({
      error: "Unexpected server error in /api/sessions-all",
      details: err?.message ?? String(err),
    });
  }
}

async function handleGetAllSessions(res: any, supabase: any) {
  // 1) Load all sessions
  const {
    data: sessionRowsRaw,
    error: sessionsError,
  } = await supabase
    .from("sessions")
    .select("id, title, project_id, persona_id, created_at")
    .order("created_at", { ascending: false });

  if (sessionsError) {
    console.error("[api/sessions-all] GET sessions error:", sessionsError);
    const e = sessionsError as PostgrestError;
    return res.status(500).json({
      error: "Failed to load sessions",
      details: e.message,
      code: e.code ?? null,
      supabaseError: sessionsError,
    });
  }

  const sessions: SessionRow[] = (sessionRowsRaw || []) as SessionRow[];
  if (sessions.length === 0) {
    return res.status(200).json({ sessions: [] });
  }

  const sessionIds = sessions.map((s) => s.id);

  // 2) Load answers for those sessions
  const {
    data: answerRowsRaw,
    error: answersError,
  } = await supabase
    .from("session_answers")
    .select(
      "id, session_id, question_id, question_text, answer_text, created_at"
    )
    .in("session_id", sessionIds);

  if (answersError) {
    console.error(
      "[api/sessions-all] GET session_answers error:",
      answersError
    );
    const e = answersError as PostgrestError;
    return res.status(500).json({
      error: "Failed to load session answers",
      details: e.message,
      code: e.code ?? null,
      supabaseError: answersError,
    });
  }

  const answers: SessionAnswerRow[] = (answerRowsRaw || []) as SessionAnswerRow[];

  // 3) Group answers by session_id
  const answersBySessionId: Record<string, SessionAnswerRow[]> = answers.reduce(
    (acc: Record<string, SessionAnswerRow[]>, a: SessionAnswerRow) => {
      if (!acc[a.session_id]) acc[a.session_id] = [];
      acc[a.session_id].push(a);
      return acc;
    },
    {}
  );

  // 4) Attach session_answers to each session
  const sessionsWithAnswers = sessions.map((s) => ({
    ...s,
    session_answers: answersBySessionId[s.id] ?? [],
  }));

  return res.status(200).json({ sessions: sessionsWithAnswers });
}
