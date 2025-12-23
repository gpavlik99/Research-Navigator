// api/session-detail.ts

import { supabaseAdminClient } from "../src/lib/supabaseServer.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res
      .status(405)
      .json({ ok: false, error: "Method not allowed. Use GET." });
  }

  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res
      .status(400)
      .json({ ok: false, error: "Missing or invalid 'id' query param." });
  }

  try {
    const { data, error } = await supabaseAdminClient
      .from("sessions")
      .select(
        `
        id,
        title,
        project_id,
        persona_id,
        created_at,
        session_answers (
          id,
          session_id,
          question_id,
          question_text,
          answer_text,
          created_at
        )
      `
      )
      .eq("id", id)
      .single();

    if (error) {
      console.error("[session-detail] DB error:", error);
      return res.status(500).json({
        ok: false,
        error: "Failed to load session from Supabase.",
        details: error.message,
      });
    }

    if (!data) {
      return res
        .status(404)
        .json({ ok: false, error: "Session not found for that id." });
    }

    return res.status(200).json({
      ok: true,
      session: data,
    });
  } catch (err: any) {
    console.error("[session-detail] Unexpected error:", err);
    return res.status(500).json({
      ok: false,
      error: "Unexpected error while loading session.",
      details: err?.message || String(err),
    });
  }
}
