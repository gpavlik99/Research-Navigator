// src/pages/Interview.tsx

import { useEffect, useMemo, useState } from "react";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Lightbulb,
  MessageSquare,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ZoomLiveMode from "@/components/ZoomLiveMode";

// Shared key for active project across pages
const ACTIVE_PROJECT_KEY = "personaPathfinder_activeProject";

type ActiveProject = {
  id: string;
  name?: string;
  description?: string;
  goals?: string;
  audience?: string;
};

type Question = {
  id: string;
  section: string;
  prompt: string;
  helper?: string;
  type?: "open" | "scale" | "multi";
};

type AnswerState = Record<
  string,
  {
    answer: string;
    notes?: string;
  }
>;

type TimelineMode = "default" | "custom";

type InterviewTimelineItem = {
  id: string;
  questionId: string;
  order: number;
};

type SavedSession = {
  id: string;
  project_id: string;
  persona_id: string | null;
  title: string;
  created_at: string | null;
};

// Local storage keys
const TIMELINE_MODE_KEY = "personaPathfinder_timelineMode";
const OBJECTIVES_KEY = "personaPathfinder_objectives";
const MUST_COVER_KEY = "personaPathfinder_mustCoverTopics";
const SHOW_FOLLOWUPS_KEY = "personaPathfinder_showFollowups";
const SHOW_AI_NOTES_KEY = "personaPathfinder_showAiNotes";
const CUSTOM_TIMELINE_KEY = "personaPathfinder_customTimeline";
const ANSWERS_KEY = "personaPathfinder_answers";
const ELAPSED_MINUTES_KEY = "personaPathfinder_elapsedMinutes";

// Zoom Live Mode
const ZOOM_LIVE_DISPLAY_NAME_KEY = "personaPathfinder_zoomLive_displayName";

// Question bank (trimmed here for brevity — this should be your existing QUESTION_BANK)
const QUESTION_BANK: Question[] = [
  // ... your existing question objects ...
];

// Helper to build default timeline
const buildDefaultTimeline = (): InterviewTimelineItem[] => {
  return QUESTION_BANK.map((q, index) => ({
    id: `timeline-${q.id}`,
    questionId: q.id,
    order: index,
  }));
};

const InterviewPage = () => {
  const [searchParams] = useSearchParams();

  const personaIdParam = searchParams.get("personaId");
  const personaNameParam =
    searchParams.get("personaName") || "Untitled persona";

  const [activeProject, setActiveProject] = useState<ActiveProject | null>(
    null
  );

  // Timer
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

  // Question + answer state
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(
    QUESTION_BANK[0]?.id ?? null
  );
  const [answers, setAnswers] = useState<AnswerState>({});
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("default");
  const [customTimeline, setCustomTimeline] = useState<InterviewTimelineItem[]>(
    []
  );
  const [objectives, setObjectives] = useState<string>("");
  const [mustCover, setMustCover] = useState<string>("");
  const [showFollowups, setShowFollowups] = useState<boolean>(true);
  const [showAiNotes, setShowAiNotes] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [recentSession, setRecentSession] = useState<SavedSession | null>(null);

  // AI suggestions toggle
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);

  // --- Zoom Live Mode (Option 1: start a session name automatically) ---
  const zoomSessionParam = searchParams.get("zoomSession");
  const zoomRoleParam = searchParams.get("zoomRole") as
    | "host"
    | "participant"
    | null;

  const [liveModeOpen, setLiveModeOpen] = useState<boolean>(false);
  const [liveSessionName, setLiveSessionName] = useState<string>(
    zoomSessionParam || ""
  );
  const [liveRole, setLiveRole] = useState<"host" | "participant">(
    zoomRoleParam === "participant" ? "participant" : "host"
  );
  const [liveDisplayName, setLiveDisplayName] = useState<string>(
    personaNameParam
  );

  // Derived counts
  const answeredCount = useMemo(
    () =>
      Object.values(answers).filter(
        (a) => a.answer && a.answer.trim().length > 0
      ).length,
    [answers]
  );
  const totalQuestions = QUESTION_BANK.length;

  // Load active project metadata from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Prefer the shared active project key
      let raw = window.localStorage.getItem(ACTIVE_PROJECT_KEY);

      // Backwards-compatibility: fall back to the older key if needed
      if (!raw) {
        raw = window.localStorage.getItem("personaPathfinder.activeProject");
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
      console.error("[Interview] Failed to parse active project:", e);
    }
  }, []);

  // Load / initialize Zoom live mode display name
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(ZOOM_LIVE_DISPLAY_NAME_KEY);
      if (saved && saved.trim()) {
        setLiveDisplayName(saved);
      } else {
        setLiveDisplayName(personaNameParam);
      }
    } catch {
      setLiveDisplayName(personaNameParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If someone opened /interview?zoomSession=..., open live mode automatically.
  useEffect(() => {
    if (zoomSessionParam) {
      setLiveSessionName(zoomSessionParam);
      setLiveRole(zoomRoleParam === "participant" ? "participant" : "host");
      setLiveModeOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomSessionParam, zoomRoleParam]);

  // Load persisted interview state (timeline, answers, etc.)
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const modeRaw = window.localStorage.getItem(TIMELINE_MODE_KEY);
      if (modeRaw === "custom") {
        setTimelineMode("custom");
      }

      const customRaw = window.localStorage.getItem(CUSTOM_TIMELINE_KEY);
      if (customRaw) {
        const parsed = JSON.parse(customRaw);
        if (Array.isArray(parsed)) {
          setCustomTimeline(parsed);
        }
      }

      const objectivesRaw = window.localStorage.getItem(OBJECTIVES_KEY);
      if (objectivesRaw) setObjectives(objectivesRaw);

      const mustCoverRaw = window.localStorage.getItem(MUST_COVER_KEY);
      if (mustCoverRaw) setMustCover(mustCoverRaw);

      const followupsRaw = window.localStorage.getItem(SHOW_FOLLOWUPS_KEY);
      if (followupsRaw === "false") setShowFollowups(false);

      const aiNotesRaw = window.localStorage.getItem(SHOW_AI_NOTES_KEY);
      if (aiNotesRaw === "false") setShowAiNotes(false);

      const answersRaw = window.localStorage.getItem(ANSWERS_KEY);
      if (answersRaw) {
        const parsed = JSON.parse(answersRaw);
        if (parsed && typeof parsed === "object") {
          setAnswers(parsed);
        }
      }

      const elapsedRaw = window.localStorage.getItem(ELAPSED_MINUTES_KEY);
      if (elapsedRaw) {
        const asNumber = parseInt(elapsedRaw, 10);
        if (!Number.isNaN(asNumber)) {
          setElapsedMinutes(asNumber);
        }
      }
    } catch (e) {
      console.error("[Interview] Failed to load persisted state:", e);
    }
  }, []);

  // Persist key parts of the interview state
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TIMELINE_MODE_KEY, timelineMode);
    window.localStorage.setItem(CUSTOM_TIMELINE_KEY, JSON.stringify(customTimeline));
    window.localStorage.setItem(OBJECTIVES_KEY, objectives);
    window.localStorage.setItem(MUST_COVER_KEY, mustCover);
    window.localStorage.setItem(SHOW_FOLLOWUPS_KEY, showFollowups ? "true" : "false");
    window.localStorage.setItem(SHOW_AI_NOTES_KEY, showAiNotes ? "true" : "false");
    window.localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
    window.localStorage.setItem(
      ELAPSED_MINUTES_KEY,
      String(elapsedMinutes)
    );
  }, [
    timelineMode,
    customTimeline,
    objectives,
    mustCover,
    showFollowups,
    showAiNotes,
    answers,
    elapsedMinutes,
  ]);

  // Simple timer effect: increment elapsed minutes every 60s
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedMinutes((prev) => prev + 1);
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Derived: ordered questions based on timeline mode
  const orderedQuestions: Question[] = useMemo(() => {
    if (timelineMode === "default") return QUESTION_BANK;

    const indexById = new Map(QUESTION_BANK.map((q) => [q.id, q]));
    const fromCustom = customTimeline
      .map((item) => indexById.get(item.questionId))
      .filter((q): q is Question => !!q);

    const missingQuestions = QUESTION_BANK.filter(
      (q) => !fromCustom.some((existing) => existing.id === q.id)
    );

    return [...fromCustom, ...missingQuestions];
  }, [timelineMode, customTimeline]);

  const currentQuestion = useMemo(
    () =>
      orderedQuestions.find((q) => q.id === currentQuestionId) ??
      orderedQuestions[0],
    [orderedQuestions, currentQuestionId]
  );

  const getNextQuestionId = (id: string | null) => {
    if (!id) return orderedQuestions[0]?.id ?? null;
    const index = orderedQuestions.findIndex((q) => q.id === id);
    if (index < 0 || index === orderedQuestions.length - 1) {
      return orderedQuestions[0]?.id ?? "intro-1";
    }
    return orderedQuestions[index + 1].id;
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        answer: value,
      },
    }));
  };

  const handleNotesChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        notes: value,
      },
    }));
  };

  const handleToggleAi = () => {
    setAiEnabled((prev) => !prev);
  };

  const handleSaveSession = async () => {
    if (!activeProject) {
      setSaveError("You need an active project before saving a session.");
      setSaveStatus(null);
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveStatus(null);

    try {
      const payload = {
        projectId: activeProject.id,
        personaId: personaIdParam,
        personaName: personaNameParam,
        elapsedMinutes,
        answers,
        objectives,
        mustCover,
      };

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        // ignore
      }

      if (!res.ok) {
        console.error("[Interview] Save session failed:", text);
        setSaveError("We couldn’t save this session. See console for details.");
        return;
      }

      const session: SavedSession | null = data?.session || null;
      if (session) {
        setRecentSession(session);
        setSaveStatus("Session saved.");
      } else {
        setSaveStatus("Session saved, but response format was unexpected.");
      }
    } catch (e: any) {
      console.error("[Interview] Unexpected error saving session:", e);
      setSaveError("Unexpected error while saving this session.");
    } finally {
      setIsSaving(false);
    }
  };

  // ────────────────────────────────────────────────────────────
  // Render helpers
  // ────────────────────────────────────────────────────────────
  const renderQuestionTile = (q: Question) => {
    const isActive = q.id === currentQuestion?.id;
    const hasAnswer =
      answers[q.id]?.answer && answers[q.id].answer.trim().length > 0;

    return (
      <button
        key={q.id}
        type="button"
        onClick={() => setCurrentQuestionId(q.id)}
        className={cn(
          "w-full rounded-md border px-2 py-2 text-left text-[11px] transition-colors",
          isActive
            ? "border-primary/80 bg-primary/5"
            : "border-border/60 bg-card/80 hover:bg-card",
          hasAnswer && "border-emerald-500/60"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-medium text-foreground">{q.prompt}</p>
            {q.helper && (
              <p className="mt-1 text-[10px] text-muted-foreground">
                {q.helper}
              </p>
            )}
          </div>
          {hasAnswer && (
            <CheckCircle2 className="mt-0.5 h-3 w-3 text-emerald-500" />
          )}
        </div>
      </button>
    );
  };

  // ────────────────────────────────────────────────────────────
  // Render
  // ────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="flex flex-col h-full">
        {/* Header / context */}
        <header className="border-b border-border/80 bg-background/95 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-4 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-semibold text-white">
                RN
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-semibold tracking-tight">
                    Research Navigator
                  </h1>
                  <Badge variant="outline" className="h-5 text-[10px]">
                    Interview mode
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Guided interview workspace for{" "}
                  <span className="font-medium text-foreground">
                    {personaNameParam}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card px-2 py-1">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">
                  {elapsedMinutes} min elapsed
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card px-2 py-1">
                <span className="text-[11px] text-muted-foreground">
                  {answeredCount}/{totalQuestions} questions with notes
                </span>
              </div>

              {activeProject && (
                <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-2 py-1 max-w-[220px]">
                  <span className="text-[10px] text-muted-foreground">
                    Active project
                  </span>
                  <span className="truncate text-xs font-medium text-foreground">
                    {activeProject.name || activeProject.id}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleToggleAi}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] transition-colors",
                  aiEnabled
                    ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border/80 bg-card text-muted-foreground"
                )}
              >
                <Brain className="h-3 w-3" />
                {aiEnabled ? "AI guidance: on" : "AI guidance: off"}
              </button>

              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs"
              >
                <Link to="/sessions">View sessions</Link>
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col gap-4 md:flex-row">
            {/* LEFT COLUMN: project context, interview map (left), current question (right) */}
            <div className="w-full md:w-2/3 flex flex-col gap-3">
              {/* Live mode (Zoom) */}
              {liveModeOpen ? (
                <ZoomLiveMode
                  sessionName={liveSessionName}
                  role={liveRole}
                  displayName={liveDisplayName}
                  context={{
                    projectName: activeProject?.name,
                    projectGoals:
                      activeProject?.goals ||
                      "Generate leads for the Testing Maturity Assessment by understanding current QA/testing practices, maturity level, and readiness for improvement.",
                    personaName: personaNameParam,
                    personaSummary: undefined,
                    mustCover: mustCover || undefined,
                  }}
                  onEnd={() => setLiveModeOpen(false)}
                />
              ) : (
                <Card className="border border-border/70 bg-card/90 p-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          Live mode (Zoom)
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Option 1: Start a live session from this page. Share the join link with the participant.
                        </p>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        Beta
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                      <div className="md:col-span-2">
                        <label className="text-[11px] text-muted-foreground">
                          Display name
                        </label>
                        <input
                          className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-xs"
                          value={liveDisplayName}
                          onChange={(e) => {
                            const v = e.target.value;
                            setLiveDisplayName(v);
                            try {
                              window.localStorage.setItem(
                                ZOOM_LIVE_DISPLAY_NAME_KEY,
                                v
                              );
                            } catch {
                              // ignore
                            }
                          }}
                          placeholder="Your name"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-muted-foreground">
                          Role
                        </label>
                        <div className="mt-1 flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant={liveRole === "host" ? "default" : "outline"}
                            className="h-8 px-2 text-xs"
                            onClick={() => setLiveRole("host")}
                          >
                            Host
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              liveRole === "participant" ? "default" : "outline"
                            }
                            className="h-8 px-2 text-xs"
                            onClick={() => setLiveRole("participant")}
                          >
                            Participant
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div className="flex-1">
                        <label className="text-[11px] text-muted-foreground">
                          Session name
                        </label>
                        <input
                          className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-xs"
                          value={liveSessionName}
                          onChange={(e) => setLiveSessionName(e.target.value)}
                          placeholder="(auto-generated if blank)"
                        />
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          Tip: leave blank and click Start to generate one.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 px-3 text-xs"
                          onClick={() => {
                            const base =
                              (activeProject?.id || "project") +
                              "-" +
                              new Date().toISOString().slice(0, 10);
                            const generated =
                              base +
                              "-" +
                              Math.random().toString(36).slice(2, 8);
                            const name = (liveSessionName || generated).trim();
                            setLiveSessionName(name);
                            setLiveModeOpen(true);
                          }}
                        >
                          Start live session
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              {/* Project context + progress */}
              <Card className="border border-border/70 bg-card/90 p-3 flex flex-col md:flex-row gap-3">
                <div className="flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground mb-1">
                    Study context
                  </p>
                  <p className="text-xs text-foreground">
                    {activeProject?.goals ||
                      "Understand current experience, pain points, and expectations for this workflow."}
                  </p>
                  {activeProject?.description && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {activeProject.description}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end justify-between gap-2 text-right">
                  <div className="text-[10px] text-muted-foreground">
                    Persona:{" "}
                    <span className="font-medium text-foreground">
                      {personaNameParam}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {answeredCount} of {totalQuestions} questions captured
                  </div>
                  <Button
                    size="sm"
                    className="h-7 px-3 text-[11px]"
                    onClick={handleSaveSession}
                    disabled={isSaving || !activeProject}
                  >
                    {isSaving ? "Saving…" : "Save session"}
                  </Button>
                  {saveStatus && (
                    <p className="text-[10px] text-emerald-600">{saveStatus}</p>
                  )}
                  {saveError && (
                    <p className="text-[10px] text-red-600">{saveError}</p>
                  )}
                </div>
              </Card>

              {/* Timeline + current question */}
              <div className="flex flex-col md:flex-row gap-3">
                {/* Interview map on the LEFT */}
                <Card className="border border-border/70 bg-card/90 p-3 w-full md:w-1/2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-3 w-3 text-muted-foreground" />
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Interview map
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span
                        className={cn(
                          "cursor-pointer px-2 py-0.5 rounded-full border",
                          timelineMode === "default"
                            ? "border-primary/60 bg-primary/10 text-primary"
                            : "border-border/60"
                        )}
                        onClick={() => setTimelineMode("default")}
                      >
                        Default
                      </span>
                      <span
                        className={cn(
                          "cursor-pointer px-2 py-0.5 rounded-full border",
                          timelineMode === "custom"
                            ? "border-primary/60 bg-primary/10 text-primary"
                            : "border-border/60"
                        )}
                        onClick={() => setTimelineMode("custom")}
                      >
                        Custom
                      </span>
                    </div>
                  </div>
                  <ScrollArea className="h-[260px] pr-2">
                    <div className="space-y-2">
                      {orderedQuestions.map((q) => renderQuestionTile(q))}
                    </div>
                  </ScrollArea>
                </Card>

                {/* Current question on the RIGHT */}
                <Card className="border border-border/70 bg-card/90 p-3 w-full md:w-1/2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-3 w-3 text-muted-foreground" />
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Current question
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={() =>
                        setCurrentQuestionId((prev) => getNextQuestionId(prev))
                      }
                    >
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>

                  {currentQuestion ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-foreground">
                        {currentQuestion.prompt}
                      </p>
                      {currentQuestion.helper && (
                        <p className="text-[11px] text-muted-foreground">
                          {currentQuestion.helper}
                        </p>
                      )}
                      <Textarea
                        value={answers[currentQuestion.id]?.answer || ""}
                        onChange={(e) =>
                          handleAnswerChange(currentQuestion.id, e.target.value)
                        }
                        placeholder="Type the participant’s answer here…"
                        className="mt-2 min-h-[80px] text-xs"
                      />
                      <Textarea
                        value={answers[currentQuestion.id]?.notes || ""}
                        onChange={(e) =>
                          handleNotesChange(currentQuestion.id, e.target.value)
                        }
                        placeholder="Optional notes, observations, or follow-ups…"
                        className="mt-2 min-h-[60px] text-[11px]"
                      />
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      No question selected.
                    </p>
                  )}
                </Card>
              </div>
            </div>

            {/* RIGHT COLUMN: objectives, must-cover topics, recent save */}
            <div className="w-full md:w-1/3 flex flex-col gap-3">
              <Card className="border border-border/70 bg-card/90 p-3 space-y-2">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Interview objectives
                </p>
                <Textarea
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder="What are you trying to understand in this conversation?"
                  className="min-h-[80px] text-xs"
                />
              </Card>

              <Card className="border border-border/70 bg-card/90 p-3 space-y-2">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Must-cover topics
                </p>
                <Textarea
                  value={mustCover}
                  onChange={(e) => setMustCover(e.target.value)}
                  placeholder="Non-negotiable topics or flows you need to hit."
                  className="min-h-[80px] text-xs"
                />
              </Card>

              <Card className="border border-border/70 bg-card/90 p-3 space-y-2">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Session status
                </p>
                {recentSession ? (
                  <div className="text-[11px] text-muted-foreground">
                    <p>
                      Last saved session:{" "}
                      <span className="font-medium text-foreground">
                        {recentSession.title}
                      </span>
                    </p>
                    <p>
                      Saved at:{" "}
                      {recentSession.created_at
                        ? new Date(
                            recentSession.created_at
                          ).toLocaleString()
                        : "Unknown"}
                    </p>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="mt-2 h-7 px-3 text-[11px]"
                    >
                      <Link to="/sessions">View all sessions</Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    No sessions saved yet. Save this interview to see it here.
                  </p>
                )}
              </Card>

              {(saveError || saveStatus) && (
                <Card className="border border-border/70 bg-card/90 p-3 space-y-1">
                  {saveError && (
                    <div className="flex items-center gap-2 text-[11px] text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      <span>{saveError}</span>
                    </div>
                  )}
                  {saveStatus && !saveError && (
                    <div className="flex items-center gap-2 text-[11px] text-emerald-600">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{saveStatus}</span>
                    </div>
                  )}
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </Layout>
  );
};

export default InterviewPage;
