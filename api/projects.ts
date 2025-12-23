// api/projects.ts

import { supabase } from "../src/lib/supabaseServer.js";

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json");

  // Helper to parse body safely whether it's already an object or a JSON string
  const getBody = () => {
    if (!req.body) return {};
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body);
      } catch {
        return {};
      }
    }
    return req.body;
  };

  try {
    // ─────────────────────────────────────────────────────
    // GET: list all projects
    // ─────────────────────────────────────────────────────
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[api/projects] GET error:", error);
        return res.status(500).json({
          ok: false,
          error: "Failed to load projects",
          details: error.message,
        });
      }

      return res.status(200).json({
        ok: true,
        projects: data ?? [],
      });
    }

    // ─────────────────────────────────────────────────────
    // POST: create a project
    // ─────────────────────────────────────────────────────
    if (req.method === "POST") {
      const body = getBody();
      const { name, description, goals, audience } = body;

      if (!name || typeof name !== "string") {
        return res.status(400).json({
          ok: false,
          error: "Project name is required",
        });
      }

      const { data, error: insertError } = await supabase
        .from("projects")
        .insert([
          {
            name,
            description: description ?? null,
            goals: goals ?? null,
            audience: audience ?? null,
          },
        ])
        .select("*")
        .single();

      if (insertError) {
        console.error("[api/projects] POST insert error:", insertError);
        return res.status(500).json({
          ok: false,
          error: "Failed to create project",
          details: insertError.message,
        });
      }

      return res.status(201).json({
        ok: true,
        project: data,
      });
    }

    // ─────────────────────────────────────────────────────
    // PUT: update an existing project
    // ─────────────────────────────────────────────────────
    if (req.method === "PUT") {
      const body = getBody();
      const { id, name, description, goals, audience } = body;

      if (!id || typeof id !== "string") {
        return res.status(400).json({
          ok: false,
          error: "Project id is required for update",
        });
      }

      if (!name || typeof name !== "string") {
        return res.status(400).json({
          ok: false,
          error: "Project name is required",
        });
      }

      const { data, error: updateError } = await supabase
        .from("projects")
        .update({
          name,
          description: description ?? null,
          goals: goals ?? null,
          audience: audience ?? null,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (updateError) {
        console.error("[api/projects] PUT update error:", updateError);
        return res.status(500).json({
          ok: false,
          error: "Failed to update project",
          details: updateError.message,
        });
      }

      return res.status(200).json({
        ok: true,
        project: data,
      });
    }

    // ─────────────────────────────────────────────────────
    // Fallback
    // ─────────────────────────────────────────────────────
    res.setHeader("Allow", "GET,POST,PUT");
    return res.status(405).json({
      ok: false,
      error: "Method not allowed",
    });
  } catch (err: any) {
    console.error("[api/projects] Unexpected error:", err);
    return res.status(500).json({
      ok: false,
      error: "Unexpected server error in /api/projects",
      details: err?.message || String(err),
    });
  }
}
