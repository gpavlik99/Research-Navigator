// api/load-session-answers.ts

import { supabaseServer } from "../src/lib/supabaseServer.js";

const supabase = supabaseServer;

export default async function handler(req: any, res: any) {
  if (!req.method || req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!supabase) {
    res.status(500).json({
      error: "Supabase client not configured on server",
    });
    return;
  }

  const sessionId =
    (req.query && (req.query.sessionId as string)) ||
    (req.query && (req.query.session_id as string));

  if (!sessionId) {
    res.status(400).json({ error: "Missing sessionId query parameter" });
    return;
  }

  try {
    const { data, error } = await supabase
      .from("session_answers")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error loading session answers from Supabase:", error);
      res.status(500).json({
        error: "Failed to load session answers from database",
        details: error.message ?? error,
      });
      return;
    }

    res.status(200).json({
      sessionId,
      answers: data ?? [],
    });
  } catch (err: any) {
    console.error("Unexpected error in load-session-answers handler:", err);
    res.status(500).json({
      error: "Unexpected error loading session answers",
      details: err?.message ?? String(err),
    });
  }
}
