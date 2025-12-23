// src/pages/Insights.tsx

import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Users,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";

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
};

type PersonaBucket = {
  personaId: string | null;
  sessions: Session[];
  totalSessions: number;
  totalAnswers: number;
  firstInterviewAt: string | null;
  lastInterviewAt: string | null;
};

type AiPersonaPattern = {
  personaRole: string;
  summary: string;
};

type AiTheme = {
  theme: string;
  description: string;
};

type AiProjectInsights = {
  highLevelSummary: string;
  personaPatterns: AiPersonaPattern[];
  topThemes: AiTheme[];
  recommendedNextSteps: string[];
};

type InsightsResponse =
  | {
      ok: true;
      projectId: string;
      stats: {
        totalSessions: number;
        totalAnswers: number;
        personasWithSessions: number;
      };
      sessions: Session[];
      byPersona: PersonaBucket[];
    }
  | {
      error: string;
      details?: string;
      [key: string]: any;
    };

// Shared key for active project across pages
const ACTIVE_PROJECT_KEY = "personaPathfinder_activeProject";

const InsightsPage = () => {
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeProjectName, setActiveProjectName] = useState<string | null>(
    null
  );
  const [activeProjectDescription, setActiveProjectDescription] = useState<
    string | null
  >(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const [stats, setStats] = useState<{
    totalSessions: number;
    totalAnswers: number;
    personasWithSessions: number;
  } | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [byPersona, setByPersona] = useState<PersonaBucket[]>([]);

  const [aiInsights, setAiInsights] = useState<AiProjectInsights | null>(null);
  const [isLoadingAiInsights, setIsLoadingAiInsights] =
    useState<boolean>(false);
  const [aiInsightsError, setAiInsightsError] = useState<string | null>(null);

  const [expandedPersona, setExpandedPersona] = useState<
    Record<string, boolean>
  >({});
  const [expandedSession, setExpandedSession] = useState<
    Record<string, boolean>
  >({});

  // 1) Read active project from localStorage (shared across pages)
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Primary key
      let raw = localStorage.getItem(ACTIVE_PROJECT_KEY);

      // Backwards-compatibility fallback (old key with dot)
      if (!raw) {
        raw = localStorage.getItem("personaPathfinder.activeProject");
      }

      if (!raw) return;

      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.id === "string") {
        setActiveProjectId(parsed.id);
        setActiveProjectName(parsed.name || null);
        setActiveProjectDescription(parsed.description || null);
      }
    } catch (e) {
      console.error("[InsightsPage] Failed to parse active project:", e);
    }
  }, []);

  // 2) Load insights for active project
  useEffect(() => {
    if (!activeProjectId) return;

    let cancelled = false;

    const loadInsights = async (projectId: string) => {
      setIsLoading(true);
      setErrorMessage(null);
      setDebugMessage(null);

      try {
        const res = await fetch(`/api/insights?projectId=${projectId}`);
        const text = await res.text();
        let data: InsightsResponse | null = null;

        try {
          data = text ? (JSON.parse(text) as InsightsResponse) : null;
        } catch {
          // not JSON
        }

        if (!res.ok || !data || ("error" in data && data.error)) {
          setErrorMessage(
            "We couldn’t generate insights for this project. Please check your API/Supabase setup."
          );
          setDebugMessage(
            data
              ? JSON.stringify(data, null, 2)
              : text || `HTTP ${res.status}`
          );
          setStats(null);
          setSessions([]);
          setByPersona([]);
          return;
        }

        if (!("ok" in data) || !data.ok) {
          setErrorMessage(
            "We received an unexpected response from /api/insights."
          );
          setDebugMessage(JSON.stringify(data, null, 2));
          setStats(null);
          setSessions([]);
          setByPersona([]);
          return;
        }

        if (cancelled) return;

        setStats(data.stats || null);
        setSessions(data.sessions || []);
        setByPersona(data.byPersona || []);
      } catch (err: any) {
        console.error("[InsightsPage] Unexpected error loading insights:", err);
        setErrorMessage("Unexpected error while loading insights.");
        setDebugMessage(err?.message || String(err));
        setStats(null);
        setSessions([]);
        setByPersona([]);
      } finally {
        setIsLoading(false);
      }
    };

    if (activeProjectId) {
      loadInsights(activeProjectId);
    } else {
      setIsLoading(false);
      setStats(null);
      setSessions([]);
      setByPersona([]);
    }
  }, [activeProjectId]);

  // 3) Ask AI to analyze answers across sessions & personas
  useEffect(() => {
    if (!activeProjectId) {
      setAiInsights(null);
      setAiInsightsError(null);
      return;
    }
    if (!sessions || sessions.length === 0) {
      setAiInsights(null);
      setAiInsightsError(null);
      return;
    }

    let cancelled = false;

    const runAnalysis = async () => {
      setIsLoadingAiInsights(true);
      setAiInsightsError(null);

      try {
        const payload = {
          projectName: activeProjectName,
          sessions: sessions.map((s) => ({
            id: s.id,
            personaLabel: s.persona_id || "Unassigned persona",
            personaId: s.persona_id,
            createdAt: s.created_at,
            answers: (s.session_answers || []).map((a) => ({
              questionId: a.question_id,
              questionText: a.question_text,
              answerText: a.answer_text,
            })),
          })),
        };

        const res = await fetch("/api/insights-summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const text = await res.text();

        if (!res.ok) {
          if (!cancelled) {
            console.error("[InsightsPage] /api/insights-summary error:", text);
            setAiInsights(null);
            setAiInsightsError(
              "We couldn’t generate AI insights for this project. Check your OpenAI API key in the environment."
            );
          }
          return;
        }

        let data: any = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch (err) {
          console.error(
            "[InsightsPage] Failed to parse AI insights JSON:",
            text
          );
          if (!cancelled) {
            setAiInsights(null);
            setAiInsightsError(
              "AI insights returned in an unexpected format. See console for details."
            );
          }
          return;
        }

        if (!data || typeof data !== "object") {
          if (!cancelled) {
            setAiInsights(null);
            setAiInsightsError("AI insights response was empty or invalid.");
          }
          return;
        }

        const normalized: AiProjectInsights = {
          highLevelSummary: data.highLevelSummary || "",
          personaPatterns: Array.isArray(data.personaPatterns)
            ? data.personaPatterns
            : [],
          topThemes: Array.isArray(data.topThemes) ? data.topThemes : [],
          recommendedNextSteps: Array.isArray(data.recommendedNextSteps)
            ? data.recommendedNextSteps
            : [],
        };

        if (!cancelled) {
          setAiInsights(normalized);
        }
      } catch (err: any) {
        console.error(
          "[InsightsPage] Unexpected error during AI insights:",
          err
        );
        if (!cancelled) {
          setAiInsights(null);
          setAiInsightsError(
            "Unexpected error while generating AI insights. See console for details."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingAiInsights(false);
        }
      }
    };

    runAnalysis();

    return () => {
      cancelled = true;
    };
  }, [activeProjectId, activeProjectName, sessions]);

  const togglePersonaExpanded = (key: string) => {
    setExpandedPersona((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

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

  const formatPersonaLabel = (bucket: PersonaBucket, index: number) => {
    if (bucket.personaId) return `Persona ${index + 1} (${bucket.personaId})`;
    return `Unassigned persona (${index + 1})`;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HEADER */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <BarChart3 className="h-3 w-3" />
                Insights
              </div>
              <h1 className="text-lg font-semibold text-foreground">
                Interview insights by project
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                See how sessions and answers roll up by persona and track
                progress for your active project.
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              {activeProjectId ? (
                <>
                  <span className="text-[11px] text-muted-foreground">
                    Active project:
                  </span>
                  <span className="max-w-xs truncate text-xs font-medium text-foreground text-right">
                    {activeProjectName || activeProjectId}
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <Link
                      to="/projects"
                      className="text-[11px] text-primary hover:underline"
                    >
                      Change project
                    </Link>
                    {/* In-page jump to By persona instead of navigation */}
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-7 px-3 text-[11px]"
                    >
                      <a href="#by-persona">View sessions</a>
                    </Button>
                  </div>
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
          {!activeProjectId && (
            <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
              No active project selected. Go to the{" "}
              <Link to="/projects" className="text-primary underline">
                Projects
              </Link>{" "}
              page to create or select a project, run interviews, and then
              return here to see insights.
            </Card>
          )}

          {/* Stats */}
          {activeProjectId && (
            <section className="space-y-3">
              <div className="text-xs font-medium text-muted-foreground">
                Project overview
              </div>

              {isLoading ? (
                <p className="text-xs text-muted-foreground">
                  Loading insights…
                </p>
              ) : !stats ? (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
                  No insights available for this project yet. Once you complete
                  sessions and save them, they will show up here.
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-3">
                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground">
                      Sessions
                    </div>
                    <div className="mt-1 text-lg font-semibold text-foreground">
                      {stats.totalSessions}
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Completed interviews saved for this project.
                    </p>
                  </Card>
                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground">
                      Answers
                    </div>
                    <div className="mt-1 text-lg font-semibold text-foreground">
                      {stats.totalAnswers}
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Individual answers captured across all questions.
                    </p>
                  </Card>
                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground">
                      Personas with sessions
                    </div>
                    <div className="mt-1 text-lg font-semibold text-foreground">
                      {stats.personasWithSessions}
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Distinct personas that have at least one saved session.
                    </p>
                  </Card>
                </div>
              )}
            </section>
          )}

          {/* AI trends across sessions & personas */}
          {activeProjectId && stats && stats.totalSessions > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />
                  AI-generated trends
                </div>
                {isLoadingAiInsights && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-1 text-[10px] text-primary">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Analyzing answers across sessions…
                  </span>
                )}
              </div>

              {aiInsightsError && (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4">
                  <p className="text-[11px] text-muted-foreground">
                    {aiInsightsError}
                  </p>
                </Card>
              )}

              {!aiInsightsError && !isLoadingAiInsights && !aiInsights && (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4">
                  <p className="text-[11px] text-muted-foreground">
                    Once you have a few completed interviews, this panel will
                    surface patterns across personas and themes using AI.
                  </p>
                </Card>
              )}

              {aiInsights && (
                <div className="grid gap-3 md:grid-cols-3">
                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground">
                      Project story
                    </div>
                    <p className="mt-1 text-xs text-foreground whitespace-pre-wrap">
                      {aiInsights.highLevelSummary ||
                        "No high-level summary generated."}
                    </p>
                  </Card>

                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      Persona patterns
                    </div>
                    {aiInsights.personaPatterns.length === 0 ? (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        No persona-specific patterns detected yet.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1">
                        {aiInsights.personaPatterns.map((p, idx) => (
                          <li key={idx} className="text-[11px] text-foreground">
                            <span className="font-semibold">
                              {p.personaRole}:
                            </span>{" "}
                            {p.summary}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>

                  <Card className="border border-border/70 bg-card/90 p-3">
                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <BarChart3 className="h-3 w-3" />
                      Themes & next steps
                    </div>
                    <div className="mt-2 space-y-2">
                      {aiInsights.topThemes.length > 0 && (
                        <div>
                          <p className="text-[10px] font-medium text-muted-foreground">
                            Top themes
                          </p>
                          <ul className="mt-1 space-y-1">
                            {aiInsights.topThemes.map((t, idx) => (
                              <li
                                key={idx}
                                className="text-[11px] text-foreground"
                              >
                                <span className="font-semibold">
                                  {t.theme}:
                                </span>{" "}
                                {t.description}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {aiInsights.recommendedNextSteps.length > 0 && (
                        <div>
                          <p className="mt-2 text-[10px] font-medium text-muted-foreground">
                            Recommended next steps
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4">
                            {aiInsights.recommendedNextSteps.map(
                              (step, idx) => (
                                <li
                                  key={idx}
                                  className="text-[11px] text-foreground"
                                >
                                  {step}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                      {aiInsights.topThemes.length === 0 &&
                        aiInsights.recommendedNextSteps.length === 0 && (
                          <p className="text-[11px] text-muted-foreground">
                            No themes or recommendations generated yet.
                          </p>
                        )}
                    </div>
                  </Card>
                </div>
              )}
            </section>
          )}

          {/* By persona (anchor target for "View sessions") */}
          {activeProjectId && stats && stats.totalSessions > 0 && (
            <section id="by-persona" className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  By persona
                </div>
              </div>

              {byPersona.length === 0 ? (
                <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
                  No persona-grouped sessions yet. Once you tag interviews with
                  personas, they will roll up here.
                </Card>
              ) : (
                <ScrollArea className="max-h-[480px] rounded-md border border-border/60 bg-card/60 p-2">
                  <div className="space-y-2">
                    {byPersona.map((bucket, index) => {
                      const key = bucket.personaId || `no-persona-${index}`;
                      const isExpanded = !!expandedPersona[key];

                      return (
                        <Card
                          key={key}
                          className="border border-border/70 bg-card/90 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <h2 className="text-sm font-semibold text-foreground">
                                  {formatPersonaLabel(bucket, index)}
                                </h2>
                                <Badge
                                  variant="outline"
                                  className="border-border/70 bg-background/60 text-[10px]"
                                >
                                  {bucket.totalSessions} sessions ·{" "}
                                  {bucket.totalAnswers} answers
                                </Badge>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground">
                                First interview:{" "}
                                {formatDateTime(bucket.firstInterviewAt)} · Last
                                interview:{" "}
                                {formatDateTime(bucket.lastInterviewAt)}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                className="h-7 px-2 text-[10px]"
                                onClick={() => togglePersonaExpanded(key)}
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="mr-1 h-3 w-3" />
                                    Hide sessions
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="mr-1 h-3 w-3" />
                                    View sessions
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-3 rounded-md border border-muted/60 bg-muted/10 p-2">
                              <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                                Sessions for this persona
                              </p>
                              <div className="space-y-2">
                                {bucket.sessions.map((s) => (
                                  <div
                                    key={s.id}
                                    className="rounded-md border border-border/60 bg-background/50 p-2"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <p className="text-[11px] font-medium text-foreground">
                                          {s.title}
                                        </p>
                                        <p className="mt-1 text-[10px] text-muted-foreground">
                                          {formatDateTime(s.created_at)}
                                        </p>
                                        <p className="mt-1 text-[10px] text-muted-foreground">
                                          {s.session_answers.length} answers
                                        </p>
                                      </div>

                                      <div>
                                        <Button
                                          type="button"
                                          size="xs"
                                          variant="outline"
                                          className="h-7 px-2 text-[10px]"
                                          onClick={() =>
                                            toggleSessionExpanded(s.id)
                                          }
                                        >
                                          {expandedSession[s.id] ? (
                                            <>
                                              <ChevronUp className="mr-1 h-3 w-3" />
                                              Hide answers
                                            </>
                                          ) : (
                                            <>
                                              <ChevronDown className="mr-1 h-3 w-3" />
                                              View answers
                                            </>
                                          )}
                                        </Button>
                                      </div>
                                    </div>

                                    {expandedSession[s.id] && (
                                      <div className="mt-2 rounded-md border border-dashed border-border/60 bg-background/40 p-2">
                                        <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                                          Answers in this session
                                        </p>
                                        <div className="space-y-1">
                                          {s.session_answers.map((a) => (
                                            <Card
                                              key={a.id}
                                              className="border border-muted/60 bg-card/80 p-2"
                                            >
                                              <p className="text-[10px] font-medium text-foreground">
                                                {a.question_text}
                                              </p>
                                              <p className="mt-1 text-[10px] text-muted-foreground whitespace-pre-wrap">
                                                {a.answer_text ||
                                                  "No answer recorded."}
                                              </p>
                                            </Card>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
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

export default InsightsPage;
