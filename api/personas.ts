// api/personas.ts

import { supabaseServer } from "../src/lib/supabaseServer.js";

const supabase = supabaseServer;

export default async function handler(req: any, res: any) {
  if (!supabase) {
    res.status(500).json({ error: "Supabase client not configured" });
    return;
  }

  if (req.method === "GET") {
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

      if (error) throw error;

      res.status(200).json({ personas: data ?? [] });
    } catch (err: any) {
      console.error("Error loading personas:", err);
      res.status(500).json({
        error: "Failed to load personas",
        details: err?.message ?? String(err),
      });
    }
    return;
  }

  if (req.method === "POST") {
    try {
      const body =
        typeof req.body === "string" ? JSON.parse(req.body) : req.body;

      const { name, role, summary, context, notes, projectId } = body || {};

      if (!name || typeof name !== "string") {
        res.status(400).json({ error: "Persona name is required" });
        return;
      }

      // If projectId is provided, we use it. If not, we create a global persona (project_id = null).
      const insertPayload: any = {
        name,
        role: role ?? null,
        summary: summary ?? null,
        context: context ?? null,
        notes: notes ?? null,
        project_id: projectId ?? null,
      };

      const { data, error } = await supabase
        .from("personas")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error) throw error;

      res.status(201).json({ persona: data });
    } catch (err: any) {
      console.error("Error creating persona:", err);
      res.status(500).json({
        error: "Failed to create persona",
        details: err?.message ?? String(err),
      });
    }
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
