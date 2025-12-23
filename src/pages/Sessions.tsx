// src/pages/Sessions.tsx

import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";

// Shared key for active project across pages
const ACTIVE_PROJECT_KEY = "personaPathfinder_activeProject";

type ActiveProject = {
  id: string;
  name?: string;
  description?: string;
  goals?: string;
  audience?: string;
};

type SessionAnswer = {
  id: string;
  session_id: string;
  question_id: string;
  question_text: string;
  answer_text: string;
  created_at: string | null;
};

type Session = {
  id: string;
  title: string;
  project_id: string;
  persona_id: string | null;
  created_at: string | null;
  session_answers: SessionAnswer[];
  persona_name?: string | null;
  elapsed_minutes?: number | null;
};

type SessionsResponse =
  | {
      ok: true;
      projectId: string;
      sessions: Session[];
    }
  | {
      error: string;
      details?: string;
      [key: string]: any;
    };

const SessionsPage = () => {
  const [activeProject, setActiveProject] = useState<ActiveProject | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const [expandedSession, setExpandedSession] = useState<
    Record<string, boolean>
  >({});

  // Load active project from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Prefer the shared active project key
      let raw = localStorage.getItem(ACTIVE_PROJECT_KEY);

      // Backwards-compatibility: fall back to the older key if needed
      if (!raw) {
        raw = localStorage.getItem("personaPathfinder.activeProject");
      }

      if (!raw) return;

      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.id === "string") {
        setActiveProject({
          id: parsed.id,
          name: parsed.name,
          description: parsed.description,
          goals: parsed.goals,
          audience: parsed.audience,
        });
      }
    } catch (e) {
      console.error("[SessionsPage] Failed to parse active project:", e);
    }
  }, []);

  // Load sessions for the active project
  useEffect(() => {
    if (!activeProject?.id) {
      setSessions([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadSessions = async () => {
      setIsLoading(true);
      setLoadError(null);
      setDebugMessage(null);

      try {
        const res = await fetch(`/api/sessions?projectId=${activeProject.id}`);
        const text = await res.text();

        let data: SessionsResponse | null = null;
        try {
          data = text ? (JSON.parse(text) as SessionsResponse) : null;
        } catch {
          // not JSON
        }

        if (!res.ok || !data || ("error" in data && data.error)) {
          setLoadError(
            "We couldn’t load sessions for this project. Please check your API/Supabase setup."
          );
          setDebugMessage(
            data
              ? JSON.stringify(data, null, 2)
              : text || `HTTP ${res.status}`
          );
          setSessions([]);
          return;
        }

        if (!("ok" in data) || !data.ok) {
          setLoadError("We received an unexpected response from /api/sessions.");
          setDebugMessage(JSON.stringify(data, null, 2));
          setSessions([]);
          return;
        }

        if (cancelled) return;

        setSessions(data.sessions || []);
      } catch (err: any) {
        console.error("[SessionsPage] Unexpected error loading sessions:", err);
        setLoadError("Unexpected error while loading sessions.");
        setDebugMessage(err?.message || String(err));
        setSessions([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadSessions();

    return () => {
      cancelled = true;
    };
  }, [activeProject?.id]);

  const toggleSessionExpanded = (sessionId: string) => {
    setExpandedSession((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  const formatDateTime = (iso: string | null) => {
    if (!iso) return "Unknown";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HEADER */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <FileText className="h-3 w-3" />
                Sessions
              </div>
              <h1 className="text-lg font-semibold text-foreground">
                Saved interviews
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Review completed sessions and drill into full Q&amp;A for each
                interview.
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
                  <Link
                    to="/projects"
                    className="mt-1 text-[11px] text-primary hover:underline"
                  >
                    Change project
                  </Link>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-muted-foreground">
                    No active project selected.
                  </span>
                  <Link
                    to="/projects"
                    className="mt-1 text-[11px] text-primary hover:underline"
                  >
                    Create or select a project
                  </Link>
                </>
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

          {!activeProject && !isLoading && (
            <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
              No active project selected. Go to the{" "}
              <Link to="/projects" className="text-primary underline">
                Projects
              </Link>{" "}
              page to select a project, run interviews, and then return here to
              see saved sessions.
            </Card>
          )}

          {activeProject && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-muted-foreground">
                  Sessions for this project
                </div>
                <Badge variant="outline" className="h-5 text-[10px]">
                  {sessions.length} sessions
                </Badge>
              </div>

              {isLoading ? (
                <Card className="border border-border/60 bg-card/80 p-4 text-xs text-muted-foreground">
                  Loading sessions…
                </Card>
              ) : sessions.length === 0 ? (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
                  No sessions saved yet for this project. Run an interview and
                  save it from the Interview page.
                </Card>
              ) : (
                <ScrollArea className="max-h-[520px] rounded-md border border-border/60 bg-card/60 p-2">
                  <div className="space-y-2">
                    {sessions.map((session) => {
                      const isExpanded = !!expandedSession[session.id];
                      return (
                        <Card
                          key={session.id}
                          className="border border-border/70 bg-card/90 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h2 className="text-sm font-semibold text-foreground">
                                  {session.title || "Untitled session"}
                                </h2>
                                {session.persona_name && (
                                  <Badge
                                    variant="outline"
                                    className="border-border/70 bg-background/60 text-[10px]"
                                  >
                                    Persona: {session.persona_name}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                Created: {formatDateTime(session.created_at)}
                              </p>
                              {typeof session.elapsed_minutes === "number" && (
                                <p className="text-[10px] text-muted-foreground">
                                  Duration: {session.elapsed_minutes} minutes
                                </p>
                              )}
                              <p className="text-[10px] text-muted-foreground">
                                Answers: {session.session_answers.length}
                              </p>
                            </div>

                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              className="h-7 px-2 text-[10px]"
                              onClick={() => toggleSessionExpanded(session.id)}
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="mr-1 h-3 w-3" />
                                  Hide Q&amp;A
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="mr-1 h-3 w-3" />
                                  View Q&amp;A
                                </>
                              )}
                            </Button>
                          </div>

                          {isExpanded && (
                            <div className="mt-3 rounded-md border border-muted/60 bg-muted/10 p-2">
                              <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                                Answers in this session
                              </p>
                              <div className="space-y-1">
                                {session.session_answers.map((a) => (
                                  <Card
                                    key={a.id}
                                    className="border border-muted/60 bg-card/80 p-2"
                                  >
                                    <p className="text-[10px] font-medium text-foreground">
                                      {a.question_text}
                                    </p>
                                    <p className="mt-1 text-[10px] text-muted-foreground whitespace-pre-wrap">
                                      {a.answer_text || "No answer recorded."}
                                    </p>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </section>
          )}
        </main>
      </div>
    </Layout>
  );
};

export default SessionsPage;
