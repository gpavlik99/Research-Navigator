// src/pages/Personas.tsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Users,
} from "lucide-react";

type Project = {
  id: string;
  name?: string;
  description?: string;
  goals?: string;
  audience?: string;
};

type Persona = {
  id: string;
  name: string;
  description: string;
  goals?: string | null;
  challenges?: string | null;
  attributes?: Record<string, any> | null;
  project_id: string;
  created_at?: string | null;
};

type ProjectsApiResponse =
  | { ok: true; projects: Project[] }
  | { ok?: false; error: string; details?: string };

type PersonasApiResponse =
  | { ok: true; personas: Persona[] }
  | { ok?: false; error: string; details?: string };

// Helper: turn "role" -> "Role", "focus_area" -> "Focus area"
function labelFromKey(key: string): string {
  const withSpaces = key.replace(/[_-]+/g, " ");
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

// Helper: format attributes object into simple lines
function renderAttributes(attrs: Record<string, any>) {
  const entries = Object.entries(attrs);
  if (entries.length === 0) {
    return (
      <p className="text-muted-foreground">
        No additional attributes captured yet.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {entries.map(([key, value]) => {
        let displayValue: string;

        if (Array.isArray(value)) {
          displayValue = value.join(", ");
        } else if (value !== null && typeof value === "object") {
          // For nested objects, still avoid raw JSON spam
          displayValue = Object.entries(value)
            .map(
              ([innerKey, innerVal]) =>
                `${labelFromKey(innerKey)}: ${String(innerVal)}`
            )
            .join("; ");
        } else {
          displayValue = String(value);
        }

        return (
          <p key={key} className="text-muted-foreground">
            <span className="font-medium text-foreground">
              {labelFromKey(key)}:
            </span>{" "}
            {displayValue}
          </p>
        );
      })}
    </div>
  );
}

const PersonasPage = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isLoadingPersonas, setIsLoadingPersonas] = useState<boolean>(true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const [expandedPersonaId, setExpandedPersonaId] = useState<string | null>(
    null
  );

  // New persona form
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newGoals, setNewGoals] = useState("");
  const [newChallenges, setNewChallenges] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // ────────────────────────────────────────────────────────────
  // Load projects + restore active project from localStorage
  // ────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const res = await fetch("/api/projects");
        const text = await res.text();

        let data: ProjectsApiResponse | null = null;
        try {
          data = text ? (JSON.parse(text) as ProjectsApiResponse) : null;
        } catch {
          // not JSON
        }

        if (!res.ok || !data || data.ok === false || "error" in data) {
          setErrorMessage(
            data && "error" in data && data.error
              ? data.error
              : "We couldn’t load projects. Please check your API/Supabase setup."
          );
          setDebugMessage(
            data ? JSON.stringify(data, null, 2) : text || `HTTP ${res.status}`
          );
          setProjects([]);
          setActiveProject(null);
          return;
        }

        const loadedProjects = data.projects || [];
        setProjects(loadedProjects);

        // Try to restore from localStorage
        if (typeof window !== "undefined") {
          try {
            const stored = window.localStorage.getItem(
              "personaPathfinder.activeProject"
            );
            if (stored) {
              const parsed = JSON.parse(stored);
              const match = loadedProjects.find((p) => p.id === parsed.id);
              if (match) {
                setActiveProject(match);
                return;
              }
            }
          } catch (e) {
            console.warn(
              "[Personas] Failed to parse activeProject from storage",
              e
            );
          }
        }

        // Fallback: first project
        if (loadedProjects.length > 0) {
          setActiveProject(loadedProjects[0]);
        } else {
          setActiveProject(null);
        }
      } catch (err: any) {
        console.error("[Personas] Unexpected error loading projects:", err);
        setErrorMessage("Unexpected error while loading projects.");
        setDebugMessage(err?.message || String(err));
        setProjects([]);
        setActiveProject(null);
      }
    };

    loadProjects();
  }, []);

  // ────────────────────────────────────────────────────────────
  // Persist active project to localStorage whenever it changes
  // ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!activeProject) {
      window.localStorage.removeItem("personaPathfinder.activeProject");
      return;
    }

    window.localStorage.setItem(
      "personaPathfinder.activeProject",
      JSON.stringify(activeProject)
    );
  }, [activeProject]);

  // ────────────────────────────────────────────────────────────
  // Load personas whenever activeProject changes
  // ────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadPersonas = async (projectId: string) => {
      setIsLoadingPersonas(true);
      setErrorMessage(null);
      setDebugMessage(null);

      try {
        const res = await fetch(
          `/api/personas?projectId=${encodeURIComponent(projectId)}`
        );
        const text = await res.text();

        let data: PersonasApiResponse | null = null;
        try {
          data = text ? (JSON.parse(text) as PersonasApiResponse) : null;
        } catch {
          // not JSON
        }

        if (!res.ok || !data || data.ok === false || "error" in data) {
          setErrorMessage(
            data && "error" in data && data.error
              ? data.error
              : "We couldn’t load personas. Please check your API/Supabase setup."
          );
          setDebugMessage(
            data ? JSON.stringify(data, null, 2) : text || `HTTP ${res.status}`
          );
          setPersonas([]);
          return;
        }

        setPersonas(data.personas || []);
      } catch (err: any) {
        console.error("[Personas] Unexpected error loading personas:", err);
        setErrorMessage("Unexpected error while loading personas.");
        setDebugMessage(err?.message || String(err));
        setPersonas([]);
      } finally {
        setIsLoadingPersonas(false);
      }
    };

    if (activeProject?.id) {
      loadPersonas(activeProject.id);
    } else {
      setPersonas([]);
      setIsLoadingPersonas(false);
    }
  }, [activeProject?.id]);

  // ────────────────────────────────────────────────────────────
  // Handlers
  // ────────────────────────────────────────────────────────────
  const handleProjectChange = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId) || null;
    setActiveProject(project);
    // personas auto-reload via useEffect
  };

  const handleTogglePersona = (id: string) => {
    setExpandedPersonaId((prev) => (prev === id ? null : id));
  };

  const handleCreatePersona = async () => {
    if (!activeProject?.id) return;
    if (!newName.trim()) return;

    setIsCreating(true);
    setErrorMessage(null);
    setDebugMessage(null);

    try {
      const payload = {
        name: newName.trim(),
        description: newDescription.trim(),
        goals: newGoals.trim() || null,
        challenges: newChallenges.trim() || null,
        attributes: null,
        projectId: activeProject.id,
        project_id: activeProject.id, // send both shapes for safety
      };

      const res = await fetch("/api/personas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: PersonasApiResponse | null = null;
      try {
        data = text ? (JSON.parse(text) as PersonasApiResponse) : null;
      } catch {
        // ignore parse error
      }

      if (!res.ok || !data || data.ok === false || "error" in data) {
        setErrorMessage(
          data && "error" in data && data.error
            ? data.error
            : "We couldn’t create the persona. Please check the API/Supabase logs."
        );
        setDebugMessage(
          data ? JSON.stringify(data, null, 2) : text || `HTTP ${res.status}`
        );
        return;
      }

      // If API returns the new list, use it; otherwise refetch
      if (Array.isArray(data.personas)) {
        setPersonas(data.personas);
      } else if (activeProject.id) {
        const reload = await fetch(
          `/api/personas?projectId=${encodeURIComponent(activeProject.id)}`
        );
        const reloadJson = await reload.json();
        if (reload.ok && reloadJson && reloadJson.personas) {
          setPersonas(reloadJson.personas);
        }
      }

      // Clear form
      setNewName("");
      setNewDescription("");
      setNewGoals("");
      setNewChallenges("");
    } catch (err: any) {
      console.error("[Personas] Unexpected error creating persona:", err);
      setErrorMessage("Unexpected error while creating persona.");
      setDebugMessage(err?.message || String(err));
    } finally {
      setIsCreating(false);
    }
  };

  const sortedPersonas = personas.slice().sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HEADER */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Users className="h-3 w-3" />
                Personas
              </div>
              <h1 className="text-lg font-semibold text-foreground">
                Personas for your project
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Define who you&apos;re interviewing so AI guidance and insights
                stay grounded in real roles and contexts.
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              {projects.length > 0 ? (
                <>
                  <span className="text-[11px] text-muted-foreground">
                    Active project:
                  </span>
                  <select
                    className="mt-1 min-w-[180px] rounded-md border border-border bg-background px-2 py-1 text-[11px] text-foreground"
                    value={activeProject?.id || ""}
                    onChange={(e) => handleProjectChange(e.target.value)}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name || p.id}
                      </option>
                    ))}
                  </select>
                  <Link
                    to="/projects"
                    className="mt-1 text-[11px] text-primary hover:underline"
                  >
                    Manage projects
                  </Link>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-muted-foreground">
                    No projects yet.
                  </span>
                  <Link
                    to="/projects"
                    className="mt-1 text-[11px] text-primary hover:underline"
                  >
                    Create a project to add personas
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="mx-auto max-w-5xl px-6 py-6 space-y-4">
          {/* Error banner */}
          {errorMessage && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{errorMessage}</span>
              </div>
              {debugMessage && (
                <pre className="mt-2 max-h-48 overflow-auto rounded bg-background/60 p-2 text-[10px] text-muted-foreground">
                  {debugMessage}
                </pre>
              )}
            </div>
          )}

          {/* No active project */}
          {!activeProject && (
            <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
              No active project selected. Go to{" "}
              <Link to="/projects" className="text-primary underline">
                Projects
              </Link>{" "}
              to create or select a project, then return here to define
              personas.
            </Card>
          )}

          {/* Personas list */}
          {activeProject && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-muted-foreground">
                  Personas for this project ({sortedPersonas.length})
                </div>
              </div>

              {isLoadingPersonas ? (
                <p className="text-xs text-muted-foreground">
                  Loading personas…
                </p>
              ) : sortedPersonas.length === 0 ? (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
                  No personas yet. Use the form below to add your first persona
                  for this project.
                </Card>
              ) : (
                <div className="space-y-3">
                  {sortedPersonas.map((persona) => {
                    const isExpanded = expandedPersonaId === persona.id;
                    const interviewUrl = `/interview?projectId=${encodeURIComponent(
                      activeProject.id
                    )}&personaId=${encodeURIComponent(
                      persona.id
                    )}&personaName=${encodeURIComponent(persona.name)}`;

                    return (
                      <Card
                        key={persona.id}
                        className="border border-border/70 bg-card/90 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {persona.name}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {persona.description}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Badge
                                variant="outline"
                                className="border-border/70 bg-card/60 text-[10px]"
                              >
                                Persona
                              </Badge>
                              {persona.goals && (
                                <Badge
                                  variant="outline"
                                  className="border-border/70 bg-card/60 text-[10px]"
                                >
                                  Has goals
                                </Badge>
                              )}
                              {persona.challenges && (
                                <Badge
                                  variant="outline"
                                  className="border-border/70 bg-card/60 text-[10px]"
                                >
                                  Has challenges
                                </Badge>
                              )}
                              {persona.attributes && (
                                <Badge
                                  variant="outline"
                                  className="border-border/70 bg-card/60 text-[10px]"
                                >
                                  Has attributes
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            {/* Use in interview button */}
                            <Button
                              asChild
                              size="xs"
                              className="h-7 px-2 text-[10px]"
                            >
                              <Link to={interviewUrl}>
                                Use in interview
                              </Link>
                            </Button>

                            {/* Expand / collapse */}
                            <Button
                              variant="ghost"
                              size="xs"
                              className="h-7 px-2 text-[10px]"
                              onClick={() => handleTogglePersona(persona.id)}
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="mr-1 h-3 w-3" />
                                  Hide details
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="mr-1 h-3 w-3" />
                                  More information
                                </>
                              )}
                            </Button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 rounded-md border border-border/70 bg-background/60 p-2 text-[11px]">
                            {persona.goals && (
                              <div className="mb-2">
                                <p className="font-semibold text-foreground">
                                  Goals
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                  {persona.goals}
                                </p>
                              </div>
                            )}
                            {persona.challenges && (
                              <div className="mb-2">
                                <p className="font-semibold text-foreground">
                                  Challenges
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                  {persona.challenges}
                                </p>
                              </div>
                            )}
                            {persona.attributes && (
                              <div className="mb-2">
                                <p className="font-semibold text-foreground">
                                  Attributes
                                </p>
                                <div className="mt-1">
                                  {renderAttributes(persona.attributes)}
                                </div>
                              </div>
                            )}
                            {!persona.goals &&
                              !persona.challenges &&
                              !persona.attributes && (
                                <p className="text-muted-foreground">
                                  No additional context captured yet.
                                </p>
                              )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* New persona form */}
          {activeProject && (
            <section className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Add a new persona to this project
              </p>
              <Card className="border border-border/70 bg-card/90 p-3">
                <div className="space-y-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-foreground">
                      Name
                    </label>
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g., Medicaid Eligibility Worker (Frontline)"
                      className="h-8 text-[12px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-foreground">
                      Short summary / role
                    </label>
                    <Textarea
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Briefly describe who this person is and their role in the workflow."
                      className="min-h-[60px] text-[12px]"
                    />
                  </div>

                  <div className="grid gap-2 md:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-foreground">
                        Goals (optional)
                      </label>
                      <Textarea
                        value={newGoals}
                        onChange={(e) => setNewGoals(e.target.value)}
                        placeholder="What are they trying to accomplish?"
                        className="min-h-[60px] text-[12px]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-foreground">
                        Challenges (optional)
                      </label>
                      <Textarea
                        value={newChallenges}
                        onChange={(e) => setNewChallenges(e.target.value)}
                        placeholder="Where do they get stuck or frustrated?"
                        className="min-h-[60px] text-[12px]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] text-muted-foreground">
                      Personas are automatically linked to{" "}
                      <span className="font-medium">
                        {activeProject.name || activeProject.id}
                      </span>
                      .
                    </p>
                    <Button
                      size="sm"
                      className="h-8 px-3 text-[11px]"
                      onClick={handleCreatePersona}
                      disabled={isCreating || !newName.trim()}
                    >
                      {isCreating ? "Saving…" : "Add Persona"}
                    </Button>
                  </div>
                </div>
              </Card>
            </section>
          )}
        </main>
      </div>
    </Layout>
  );
};

export default PersonasPage;
