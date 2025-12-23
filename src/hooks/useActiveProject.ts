// src/hooks/useActiveProject.ts

import { useCallback, useEffect, useState } from "react";

export type ActiveProject = {
  id: string;
  name?: string;
  description?: string;
  goals?: string;
  audience?: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export const ACTIVE_PROJECT_KEY = "personaPathfinder_activeProject";
const LEGACY_ACTIVE_PROJECT_KEY = "personaPathfinder.activeProject";

function readStoredActiveProject(): ActiveProject | null {
  if (typeof window === "undefined") return null;

  try {
    let raw = window.localStorage.getItem(ACTIVE_PROJECT_KEY);

    // Backwards-compatibility: also check the old key if the new one is empty
    if (!raw) {
      raw = window.localStorage.getItem(LEGACY_ACTIVE_PROJECT_KEY);
    }

    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.id) return null;

    return {
      id: parsed.id,
      name: parsed.name,
      description: parsed.description,
      goals: parsed.goals,
      audience: parsed.audience,
      created_at: parsed.created_at ?? null,
      updated_at: parsed.updated_at ?? null,
    };
  } catch (e) {
    console.warn("[useActiveProject] Failed to read stored project", e);
    return null;
  }
}

function writeStoredActiveProject(project: ActiveProject | null) {
  if (typeof window === "undefined") return;

  try {
    if (!project) {
      window.localStorage.removeItem(ACTIVE_PROJECT_KEY);
      window.localStorage.removeItem(LEGACY_ACTIVE_PROJECT_KEY);
      return;
    }

    const payload = JSON.stringify(project);
    window.localStorage.setItem(ACTIVE_PROJECT_KEY, payload);
    window.localStorage.setItem(LEGACY_ACTIVE_PROJECT_KEY, payload);
  } catch (e) {
    console.warn("[useActiveProject] Failed to write stored project", e);
  }
}

export function useActiveProject() {
  const [activeProject, setActiveProjectState] = useState<ActiveProject | null>(
    null
  );

  // Initialize from localStorage on first mount
  useEffect(() => {
    const stored = readStoredActiveProject();
    if (stored) {
      setActiveProjectState(stored);
    }
  }, []);

  const setActiveProject = useCallback((project: ActiveProject | null) => {
    setActiveProjectState(project);
    writeStoredActiveProject(project);
  }, []);

  return { activeProject, setActiveProject };
}
