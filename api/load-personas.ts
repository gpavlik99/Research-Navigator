// api/load-personas.ts

import { supabaseServer } from "../src/lib/supabaseServer.js";

const supabase = supabaseServer;

export default async function handler(req: any, res: any) {
  if (!supabase) {
    console.error(
      "Supabase client could not be resolved from src/lib/supabaseServer.js"
    );
    res.status(500).json({
      error: "Supabase client not configured on server",
    });
    return;
  }

  if (req.method && req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const projectId =
      (req.query && (req.query.projectId as string)) ||
      (req.query && (req.query.project_id as string)) ||
      null;

    let query = supabase
      .from("personas")
      .select("*")
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error loading personas from Supabase:", error);
      res.status(500).json({
        error: "Failed to load personas from database",
        details: error.message ?? error,
      });
      return;
    }

    res.status(200).json({
      personas: data ?? [],
    });
  } catch (err: any) {
    console.error("Unexpected error in load-personas handler:", err);
    res.status(500).json({
      error: "Unexpected error loading personas",
      details: err?.message ?? String(err),
    });
  }
}
