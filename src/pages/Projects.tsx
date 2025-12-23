// src/pages/Projects.tsx

import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Edit3,
  Files,
  Folder,
  Star,
} from "lucide-react";

// Shared key for active project across pages
const ACTIVE_PROJECT_KEY = "personaPathfinder_activeProject";

type Project = {
  id: string;
  name?: string;
  description?: string;
  goals?: string;
  audience?: string;
  created_at?: string | null;
  updated_at?: string | null;
};

type ProjectsResponse =
  | {
      ok: true;
      projects: Project[];
    }
  | {
      error: string;
      details?: string;
      [key: string]: any;
    };

const ProjectsPage = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newGoals, setNewGoals] = useState("");
  const [newAudience, setNewAudience] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [editProjectId, setEditProjectId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editGoals, setEditGoals] = useState("");
  const [editAudience, setEditAudience] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Load projects on mount
  useEffect(() => {
    const loadProjects = async () => {
      setIsLoading(true);
      setLoadError(null);
      setDebugMessage(null);

      try {
        const res = await fetch("/api/projects");
        const text = await res.text();
        let data: ProjectsResponse | null = null;

        try {
          data = text ? (JSON.parse(text) as ProjectsResponse) : null;
        } catch (parseErr) {
          console.error("[Projects] Failed to parse JSON:", parseErr, text);
          setDebugMessage(
            `Failed to parse projects response JSON. Raw response:\n${text}`
          );
        }

        if (!res.ok || !data || "error" in data) {
          console.error("[Projects] Failed to load projects:", data || text);
          setLoadError("We couldn’t load projects. See console for details.");
          return;
        }

        const loadedProjects = data.projects || [];
        setProjects(loadedProjects);

        // Restore active project from shared storage used across pages
        try {
          if (typeof window !== "undefined") {
            // Newer key used across pages
            let stored = window.localStorage.getItem(ACTIVE_PROJECT_KEY);

            // Backwards-compatibility: fall back to the older key if needed
            if (!stored) {
              stored = window.localStorage.getItem(
                "personaPathfinder.activeProject"
              );
            }

            if (stored) {
              const parsed = JSON.parse(stored);
              const match = loadedProjects.find((p) => p.id === parsed.id);
              if (match) {
                setActiveProject(match);
                return;
              }
            }
          }
        } catch (storageErr) {
          console.warn(
            "[Projects] Failed to restore active project from localStorage",
            storageErr
          );
        }

        // If no active project stored, default to the first one
        if (loadedProjects.length > 0 && !activeProject) {
          setActiveProject(loadedProjects[0]);
          if (typeof window !== "undefined") {
            window.localStorage.setItem(
              ACTIVE_PROJECT_KEY,
              JSON.stringify(loadedProjects[0])
            );
          }
        }
      } catch (err: any) {
        console.error("[Projects] Unexpected error while loading projects:", err);
        setLoadError("We couldn’t load projects. See console for details.");
        setDebugMessage(err?.message || String(err));
      } finally {
        setIsLoading(false);
      }
    };

    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist active project to shared key whenever it changes
  useEffect(() => {
    if (!activeProject) return;
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          ACTIVE_PROJECT_KEY,
          JSON.stringify({
            id: activeProject.id,
            name: activeProject.name,
            description: activeProject.description,
            goals: activeProject.goals,
            audience: activeProject.audience,
          })
        );
      }
    } catch (err) {
      console.warn("[Projects] Failed to persist active project:", err);
    }
  }, [activeProject]);

  const handleSetActive = (project: Project) => {
    setActiveProject(project);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          ACTIVE_PROJECT_KEY,
          JSON.stringify({
            id: project.id,
            name: project.name,
            description: project.description,
            goals: project.goals,
            audience: project.audience,
          })
        );
      }
    } catch (err) {
      console.warn("[Projects] Failed to persist active project:", err);
    }
  };

  const handleCreateProject = async () => {
    setIsCreating(true);
    setLoadError(null);
    setDebugMessage(null);

    try {
      const payload = {
        name: newName.trim(),
        description: newDescription.trim() || null,
        goals: newGoals.trim() || null,
        audience: newAudience.trim() || null,
      };

      if (!payload.name) {
        setLoadError("Please enter a project name.");
        setIsCreating(false);
        return;
      }

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        // ignore parse error
      }

      if (!res.ok) {
        console.error("[Projects] Create project failed:", text);
        setLoadError("We couldn’t create that project. See console for details.");
        setDebugMessage(text);
        return;
      }

      const created: Project = data?.project || {
        id: data?.id,
        ...payload,
      };

      // Prepend new project
      const updated = [created, ...projects];
      setProjects(updated);

      // Set the newest as active
      if (updated.length > 0) {
        setActiveProject(updated[0]);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            ACTIVE_PROJECT_KEY,
            JSON.stringify(updated[0])
          );
        }
      }

      // Reset form
      setNewName("");
      setNewDescription("");
      setNewGoals("");
      setNewAudience("");
    } catch (err: any) {
      console.error("[Projects] Unexpected error creating project:", err);
      setLoadError("We couldn’t create that project. See console for details.");
      setDebugMessage(err?.message || String(err));
    } finally {
      setIsCreating(false);
    }
  };

  const handleStartEdit = (project: Project) => {
    setEditProjectId(project.id);
    setEditName(project.name || "");
    setEditDescription(project.description || "");
    setEditGoals(project.goals || "");
    setEditAudience(project.audience || "");
  };

  const handleCancelEdit = () => {
    setEditProjectId(null);
    setEditName("");
    setEditDescription("");
    setEditGoals("");
    setEditAudience("");
  };

  const handleSaveEdit = async () => {
    if (!editProjectId) return;

    setIsUpdating(true);
    setLoadError(null);
    setDebugMessage(null);

    try {
      const payload = {
        id: editProjectId,
        name: editName.trim(),
        description: editDescription.trim() || null,
        goals: editGoals.trim() || null,
        audience: editAudience.trim() || null,
      };

      if (!payload.name) {
        setLoadError("Project name is required.");
        setIsUpdating(false);
        return;
      }

      const res = await fetch("/api/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        // ignore parse error
      }

      if (!res.ok) {
        console.error("[Projects] Update project failed:", text);
        setLoadError("We couldn’t save those changes. See console for details.");
        setDebugMessage(text);
        return;
      }

      const updatedProject: Project = data?.project || payload;

      const updatedList = projects.map((p) =>
        p.id === updatedProject.id ? { ...p, ...updatedProject } : p
      );
      setProjects(updatedList);

      if (activeProject?.id === updatedProject.id) {
        setActiveProject({ ...activeProject, ...updatedProject });
      }

      handleCancelEdit();
    } catch (err: any) {
      console.error("[Projects] Unexpected error updating project:", err);
      setLoadError("We couldn’t save those changes. See console for details.");
      setDebugMessage(err?.message || String(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "—";
      return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  // Render
  // ────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HEADER */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Folder className="h-3 w-3" />
                Projects
              </div>
              <h1 className="text-lg font-semibold text-foreground">
                Research projects
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Create and manage projects, then link personas and interviews
                for each one.
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              {activeProject ? (
                <>
                  <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-2 py-1">
                    <span className="text-[10px] text-muted-foreground">
                      Active project
                    </span>
                    <span className="max-w-[180px] truncate text-xs font-medium text-foreground">
                      {activeProject.name || activeProject.id}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Last updated:{" "}
                    {formatDate(
                      activeProject.updated_at || activeProject.created_at
                    )}
                  </span>
                  {activeProject.audience && (
                    <span className="text-[11px] text-muted-foreground">
                      Audience: {activeProject.audience}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  No active project selected.
                </span>
              )}
            </div>
          </div>
        </header>

        {/* BODY */}
        <main className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-4">
          {loadError && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{loadError}</span>
              </div>
              {debugMessage && (
                <pre className="mt-2 max-h-48 overflow-auto rounded bg-background/60 p-2 text-[10px] text-muted-foreground">
                  {debugMessage}
                </pre>
              )}
            </div>
          )}

          {/* CREATE FORM */}
          <section className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <Card className="border border-border/60 bg-card/90 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Files className="h-3 w-3" />
                  New project
                </div>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-foreground">
                    Project name
                  </label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Testing Maturity Self-Assessment"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-foreground">
                    Brief description
                  </label>
                  <Input
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="e.g., Open enrollment discovery"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-foreground">
                    Who you want to interview (audience)
                  </label>
                  <Input
                    value={newAudience}
                    onChange={(e) => setNewAudience(e.target.value)}
                    placeholder="e.g., QA leads, engineering managers"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-medium text-foreground">
                    Goals (optional)
                  </label>
                  <Textarea
                    value={newGoals}
                    onChange={(e) => setNewGoals(e.target.value)}
                    placeholder="What are you trying to learn or improve?"
                    className="min-h-[72px] text-xs"
                  />
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                <Button
                  size="sm"
                  className="h-8 px-4 text-xs"
                  onClick={handleCreateProject}
                  disabled={isCreating}
                >
                  {isCreating ? "Creating…" : "Create project"}
                </Button>
              </div>
            </Card>

            {/* EDIT PANEL */}
            {editProjectId && (
              <Card className="border border-border/60 bg-card/90 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Edit3 className="h-3 w-3" />
                  Edit project
                </div>

                <div className="mt-3 grid gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-foreground">
                      Project name
                    </label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-foreground">
                      Brief description
                    </label>
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="min-h-[60px] text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-foreground">
                    Who you want to interview (audience)
                    </label>
                    <Input
                      value={editAudience}
                      onChange={(e) => setEditAudience(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-foreground">
                      Project goals
                    </label>
                    <Textarea
                      value={editGoals}
                      onChange={(e) => setEditGoals(e.target.value)}
                      className="min-h-[60px] text-xs"
                    />
                  </div>
                </div>

                <div className="mt-3 flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-3 text-xs"
                    onClick={handleCancelEdit}
                    disabled={isUpdating}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 px-4 text-xs"
                    onClick={handleSaveEdit}
                    disabled={isUpdating}
                  >
                    {isUpdating ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </Card>
            )}
          </section>

          {/* PROJECT LIST */}
          <section>
            <Card className="border border-border/60 bg-card/90 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Files className="h-3 w-3" />
                  Existing projects
                  <Badge variant="outline" className="h-5 text-[10px]">
                    {projects.length}
                  </Badge>
                </div>
              </div>

              {isLoading ? (
                <Card className="border border-border/60 bg-card/80 p-4 text-xs text-muted-foreground">
                  Loading projects…
                </Card>
              ) : projects.length === 0 ? (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
                  No projects yet. Create a project to get started.
                </Card>
              ) : (
                <div className="mt-3 space-y-2">
                  {projects.map((project) => {
                    const isActive = activeProject?.id === project.id;
                    return (
                      <Card
                        key={project.id}
                        className={`border p-3 ${
                          isActive
                            ? "border-primary/70 bg-primary/5"
                            : "border-border/70 bg-card/90"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h2 className="text-sm font-semibold text-foreground">
                                {project.name || "Untitled project"}
                              </h2>
                              {isActive && (
                                <Badge
                                  variant="outline"
                                  className="border-primary/70 bg-primary/10 text-[10px] text-primary"
                                >
                                  <Star className="mr-1 h-3 w-3" />
                                  Active
                                </Badge>
                              )}
                              {project.audience && (
                                <Badge
                                  variant="outline"
                                  className="max-w-[220px] truncate text-[10px] text-muted-foreground border-border/80 bg-background/60"
                                >
                                  Audience: {project.audience}
                                </Badge>
                              )}
                            </div>
                            {project.description && (
                              <p className="text-[11px] text-muted-foreground">
                                {project.description}
                              </p>
                            )}
                            {project.goals && (
                              <p className="text-[11px] text-muted-foreground">
                                <span className="font-medium">Goals:</span>{" "}
                                {project.goals}
                              </p>
                            )}
                            {project.audience && (
                              <p className="text-[11px] text-muted-foreground">
                                <span className="font-medium">Audience:</span>{" "}
                                {project.audience}
                              </p>
                            )}
                            <p className="text-[10px] text-muted-foreground">
                              Created: {formatDate(project.created_at)} · Updated:{" "}
                              {formatDate(project.updated_at)}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <Button
                              size="sm"
                              variant={isActive ? "outline" : "secondary"}
                              className="h-7 px-3 text-[11px]"
                              onClick={() => handleSetActive(project)}
                            >
                              {isActive ? (
                                <>
                                  <Star className="mr-1 h-3 w-3" />
                                  Active
                                </>
                              ) : (
                                "Set active"
                              )}
                            </Button>
                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => handleStartEdit(project)}
                              >
                                <Edit3 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>
        </main>
      </div>
    </Layout>
  );
};

export default ProjectsPage;
