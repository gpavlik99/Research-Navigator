// api/insights.ts

import { createClient, PostgrestError } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "[api/insights] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars."
  );
}

// Use `any` here to avoid strict TS/never issues in this environment
const supabaseAdminClient: any =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? (createClient<any>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }) as any)
    : null;

// Lightweight row types just for clarity (TS won't fight us because we cast)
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

    const projectId = req.query.projectId as string | undefined;

    if (!projectId) {
      return res.status(400).json({ error: "Missing projectId query param" });
    }

    return await handleInsightsForProject(projectId, res, supabaseAdminClient);
  } catch (err: any) {
    console.error("[api/insights] Top-level error:", err);
    return res.status(500).json({
      error: "Unexpected server error in /api/insights",
      details: err?.message ?? String(err),
    });
  }
}

async function handleInsightsForProject(
  projectId: string,
  res: any,
  supabase: any
) {
  // 1) Load sessions for this project
  const {
    data: sessionRowsRaw,
    error: sessionsError,
  } = await supabase
    .from("sessions")
    .select("id, title, project_id, persona_id, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (sessionsError) {
    console.error("[api/insights] GET sessions error:", sessionsError);
    const e = sessionsError as PostgrestError;
    return res.status(500).json({
      error: "Failed to load sessions for insights",
      details: e.message,
      code: e.code ?? null,
      supabaseError: sessionsError,
    });
  }

  const sessions: SessionRow[] = (sessionRowsRaw || []) as SessionRow[];

  if (sessions.length === 0) {
    return res.status(200).json({
      ok: true,
      projectId,
      stats: {
        totalSessions: 0,
        totalAnswers: 0,
        personasWithSessions: 0,
      },
      sessions: [],
      byPersona: [],
    });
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
    console.error("[api/insights] GET session_answers error:", answersError);
    const e = answersError as PostgrestError;
    return res.status(500).json({
      error: "Failed to load session answers for insights",
      details: e.message,
      code: e.code ?? null,
      supabaseError: answersError,
    });
  }

  const answers: SessionAnswerRow[] = (answerRowsRaw || []) as SessionAnswerRow[];

  // 3) Attach answers to sessions
  const answersBySessionId: Record<string, SessionAnswerRow[]> = answers.reduce(
    (acc: Record<string, SessionAnswerRow[]>, a: SessionAnswerRow) => {
      if (!acc[a.session_id]) acc[a.session_id] = [];
      acc[a.session_id].push(a);
      return acc;
    },
    {}
  );

  const sessionsWithAnswers = sessions.map((s) => ({
    ...s,
    session_answers: answersBySessionId[s.id] ?? [],
  }));

  // 4) Build a byPersona aggregation
  type PersonaBucket = {
    personaId: string | null;
    sessions: SessionRow[];
    totalSessions: number;
    totalAnswers: number;
    firstInterviewAt: string | null;
    lastInterviewAt: string | null;
  };

  const byPersonaMap: Record<string, PersonaBucket> = {};

  for (const s of sessions) {
    const key = s.persona_id || "no-persona";

    if (!byPersonaMap[key]) {
      byPersonaMap[key] = {
        personaId: s.persona_id ?? null,
        sessions: [],
        totalSessions: 0,
        totalAnswers: 0,
        firstInterviewAt: null,
        lastInterviewAt: null,
      };
    }

    const bucket = byPersonaMap[key];
    bucket.sessions.push(s);
    bucket.totalSessions += 1;

    const sessionAnswers = answersBySessionId[s.id] ?? [];
    bucket.totalAnswers += sessionAnswers.length;

    // Update first/last interview dates
    if (s.created_at) {
      const ts = new Date(s.created_at).toISOString();

      if (!bucket.firstInterviewAt || ts < bucket.firstInterviewAt) {
        bucket.firstInterviewAt = ts;
      }
      if (!bucket.lastInterviewAt || ts > bucket.lastInterviewAt) {
        bucket.lastInterviewAt = ts;
      }
    }
  }

  const byPersona = Object.values(byPersonaMap);

  // 5) Simple stats
  const totalSessions = sessions.length;
  const totalAnswers = answers.length;
  const personasWithSessions = byPersona.length;

  return res.status(200).json({
    ok: true,
    projectId,
    stats: {
      totalSessions,
      totalAnswers,
      personasWithSessions,
    },
    sessions: sessionsWithAnswers,
    byPersona,
  });
}
