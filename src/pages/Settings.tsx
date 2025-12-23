import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";

// Timeline settings keys
const TIMELINE_MODE_KEY = "personaPathfinder_timelineMode"; // "default" | "custom"
const OBJECTIVES_KEY = "personaPathfinder_objectives";
const MUST_COVER_KEY = "personaPathfinder_mustCoverTopics";

// AI behavior keys
const SHOW_FOLLOWUPS_KEY = "personaPathfinder_showFollowups";
const SHOW_AI_NOTES_KEY = "personaPathfinder_showAiNotes";
const AI_ROUTING_STYLE_KEY = "personaPathfinder_aiRoutingStyle";

// Zoom Live Mode keys (used by the Interview "Live mode" panel)
const ZOOM_LIVE_AI_ENABLED_KEY = "personaPathfinder_zoomLive_aiEnabled";
const ZOOM_LIVE_AI_INTERVAL_KEY = "personaPathfinder_zoomLive_aiIntervalSec";

type AiRoutingStyle = "conservative" | "balanced" | "exploratory";
type TimelineChoice = "default" | "ai";

const Settings = () => {
  // ---- Interview timeline defaults ----
  const [timelineChoice, setTimelineChoice] =
    useState<TimelineChoice>("default");
  const [objectives, setObjectives] = useState("");
  const [mustCover, setMustCover] = useState("");

  // ---- AI behavior controls ----
  const [showFollowups, setShowFollowups] = useState(true);
  const [showAiNotes, setShowAiNotes] = useState(true);
  const [aiRoutingStyle, setAiRoutingStyle] =
    useState<AiRoutingStyle>("balanced");

  // ---- Live mode (Zoom) ----
  const [zoomAiEnabled, setZoomAiEnabled] = useState(true);
  const [zoomAiIntervalSec, setZoomAiIntervalSec] = useState<number>(8);

  // Load settings from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Timeline mode
      const modeRaw = window.localStorage.getItem(TIMELINE_MODE_KEY);
      if (modeRaw === "custom") {
        setTimelineChoice("ai");
      } else {
        setTimelineChoice("default");
      }

      const objectivesRaw = window.localStorage.getItem(OBJECTIVES_KEY);
      if (objectivesRaw) setObjectives(objectivesRaw);

      const mustCoverRaw = window.localStorage.getItem(MUST_COVER_KEY);
      if (mustCoverRaw) setMustCover(mustCoverRaw);

      // AI behavior
      const followRaw = window.localStorage.getItem(SHOW_FOLLOWUPS_KEY);
      const notesRaw = window.localStorage.getItem(SHOW_AI_NOTES_KEY);
      const routingRaw = window.localStorage.getItem(AI_ROUTING_STYLE_KEY);

      if (followRaw === "true" || followRaw === "false") {
        setShowFollowups(followRaw === "true");
      }
      if (notesRaw === "true" || notesRaw === "false") {
        setShowAiNotes(notesRaw === "true");
      }
      if (
        routingRaw === "conservative" ||
        routingRaw === "balanced" ||
        routingRaw === "exploratory"
      ) {
        setAiRoutingStyle(routingRaw);
      }

      // Zoom Live Mode
      const zoomEnabledRaw = window.localStorage.getItem(ZOOM_LIVE_AI_ENABLED_KEY);
      const zoomIntervalRaw = window.localStorage.getItem(ZOOM_LIVE_AI_INTERVAL_KEY);
      if (zoomEnabledRaw === "true" || zoomEnabledRaw === "false") {
        setZoomAiEnabled(zoomEnabledRaw === "true");
      }
      if (zoomIntervalRaw) {
        const n = parseInt(zoomIntervalRaw, 10);
        if (!Number.isNaN(n) && n >= 4 && n <= 60) {
          setZoomAiIntervalSec(n);
        }
      }
    } catch (e) {
      console.error("Failed to load Settings from localStorage", e);
    }
  }, []);

  // Persist timeline settings when they change
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Map UI choice -> internal value Interview.tsx expects
      const internalMode = timelineChoice === "ai" ? "custom" : "default";
      window.localStorage.setItem(TIMELINE_MODE_KEY, internalMode);
      window.localStorage.setItem(OBJECTIVES_KEY, objectives);
      window.localStorage.setItem(MUST_COVER_KEY, mustCover);
    } catch (e) {
      console.error("Failed to save timeline settings", e);
    }
  }, [timelineChoice, objectives, mustCover]);

  // Persist AI behavior settings when they change
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.setItem(SHOW_FOLLOWUPS_KEY, String(showFollowups));
      window.localStorage.setItem(SHOW_AI_NOTES_KEY, String(showAiNotes));
      window.localStorage.setItem(AI_ROUTING_STYLE_KEY, aiRoutingStyle);
    } catch (e) {
      console.error("Failed to save AI behavior settings", e);
    }
  }, [showFollowups, showAiNotes, aiRoutingStyle]);

  // Persist Zoom Live Mode settings when they change
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(ZOOM_LIVE_AI_ENABLED_KEY, String(zoomAiEnabled));
      window.localStorage.setItem(ZOOM_LIVE_AI_INTERVAL_KEY, String(zoomAiIntervalSec));
    } catch (e) {
      console.error("Failed to save Zoom live mode settings", e);
    }
  }, [zoomAiEnabled, zoomAiIntervalSec]);

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Control how your interview scripts are built and how the AI behaves
            during live sessions.
          </p>
        </div>

        {/* INTERVIEW TIMELINE DEFAULTS */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                Interview timeline defaults
              </CardTitle>
              <Badge variant="outline" className="text-[10px]">
                Script &amp; flow
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-muted-foreground">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                Default interview script
              </p>
              <p className="text-xs text-muted-foreground">
                Choose whether new sessions should use the built-in research
                template, or an AI-generated timeline shaped by your objectives
                and must-cover topics.
              </p>

              <RadioGroup
                value={timelineChoice}
                onValueChange={(value) =>
                  setTimelineChoice(value as TimelineChoice)
                }
                className="mt-3 space-y-2"
              >
                <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2">
                  <RadioGroupItem
                    value="default"
                    id="timeline-default"
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="timeline-default"
                      className="text-xs font-medium text-foreground"
                    >
                      Use default interview template
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      A general-purpose user research flow covering context,
                      goals, workflow, pain points, and ideal future.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2">
                  <RadioGroupItem
                    value="ai"
                    id="timeline-ai"
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="timeline-ai"
                      className="text-xs font-medium text-foreground"
                    >
                      Use AI-generated timeline based on my goals
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Let AI create a custom sequence of questions that aligns
                      with your objectives and must-cover topics for this
                      season of research.
                    </p>
                  </div>
                </div>
              </RadioGroup>

              <p className="mt-1 text-[11px] text-muted-foreground">
                If no custom AI timeline has been generated yet, the app will
                fall back to the default template.
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-dashed border-border">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                Research objectives
              </p>
              <p className="text-xs text-muted-foreground">
                High-level goals for this round of research. These help AI frame
                which questions matter most.
              </p>
              <Textarea
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                rows={3}
                placeholder="Example: Understand how state QA leads manage test coverage across vendors and tools, and where reporting or audit prep breaks down."
              />
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                Must-cover topics
              </p>
              <p className="text-xs text-muted-foreground">
                Things you absolutely do not want to miss in interviews (one per
                line is fine). These can guide AI when generating or routing
                the timeline.
              </p>
              <Textarea
                value={mustCover}
                onChange={(e) => setMustCover(e.target.value)}
                rows={3}
                placeholder={`Examples:\n• Current test management tools and workarounds\n• How they track coverage / traceability today\n• Pain points preparing for audits or leadership reviews`}
              />
            </div>
          </CardContent>
        </Card>

        {/* LIVE MODE (ZOOM) */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Live mode (Zoom)</CardTitle>
              <Badge variant="outline" className="text-[10px]">
                Beta
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p className="text-xs text-muted-foreground">
              Controls for the Zoom live mode panel on the Interview page.
            </p>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium">AI suggestions in live mode</Label>
                <p className="text-xs text-muted-foreground">
                  When enabled, Research Navigator will suggest next questions based on the live transcript.
                </p>
              </div>
              <Switch
                checked={zoomAiEnabled}
                onCheckedChange={(checked) => setZoomAiEnabled(Boolean(checked))}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">AI refresh interval (seconds)</Label>
              <input
                className="h-9 w-32 rounded-md border border-border bg-background px-2 text-sm text-foreground"
                type="number"
                min={4}
                max={60}
                value={zoomAiIntervalSec}
                onChange={(e) => setZoomAiIntervalSec(Number(e.target.value || 8))}
              />
              <p className="text-[11px] text-muted-foreground">
                Keep this between 6–15 seconds for a smooth experience.
              </p>
            </div>

            <div className="rounded-md border border-border/70 bg-muted/30 p-3">
              <p className="text-xs font-semibold text-foreground">Required env vars</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Set these in Vercel (or your local env) for live mode to work:
              </p>
              <ul className="mt-2 list-disc pl-5 text-xs">
                <li>
                  <code>ZOOM_VIDEO_SDK_KEY</code>
                </li>
                <li>
                  <code>ZOOM_VIDEO_SDK_SECRET</code>
                </li>
                <li>
                  <code>OPENAI_API_KEY</code> (for AI suggestions)
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* AI BEHAVIOR CONTROLS */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                AI behavior during interviews
              </CardTitle>
              <Badge variant="outline" className="text-[10px]">
                AI controls
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 text-sm text-muted-foreground">
            {/* Follow-up behavior */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                Follow-up question behavior
              </p>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Suggest follow-up questions
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    When enabled, the AI can propose specific follow-up
                    questions to ask after each answer.
                  </p>
                </div>
                <Switch
                  checked={showFollowups}
                  onCheckedChange={(checked) =>
                    setShowFollowups(Boolean(checked))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-dashed border-border pt-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Suggest prompts to deepen answers
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    When enabled, the AI will add short suggestions to help you
                    encourage the participant to elaborate, without adding extra
                    questions.
                  </p>
                </div>
                <Switch
                  checked={showAiNotes}
                  onCheckedChange={(checked) =>
                    setShowAiNotes(Boolean(checked))
                  }
                />
              </div>

              <p className="mt-1 text-[11px] text-muted-foreground">
                You can turn both off if you&apos;d prefer to run interviews
                purely from your own script and pacing.
              </p>
            </div>

            {/* Routing style */}
            <div className="space-y-3 pt-2 border-t border-border">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                AI routing style
              </p>
              <p className="text-xs text-muted-foreground">
                Controls how aggressive the AI should be about skipping or
                reordering questions based on what it&apos;s hearing.
              </p>

              <RadioGroup
                value={aiRoutingStyle}
                onValueChange={(value) =>
                  setAiRoutingStyle(
                    value as "conservative" | "balanced" | "exploratory"
                  )
                }
                className="mt-2 space-y-2"
              >
                <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2">
                  <RadioGroupItem
                    value="conservative"
                    id="routing-conservative"
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="routing-conservative"
                      className="text-xs font-medium text-foreground"
                    >
                      Conservative
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Stick closely to the full script. Only skip questions in
                      very obvious cases.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2">
                  <RadioGroupItem
                    value="balanced"
                    id="routing-balanced"
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="routing-balanced"
                      className="text-xs font-medium text-foreground"
                    >
                      Balanced
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Default. Skip a few questions when they&apos;re clearly
                      irrelevant and follow interesting threads when helpful.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2">
                  <RadioGroupItem
                    value="exploratory"
                    id="routing-exploratory"
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="routing-exploratory"
                      className="text-xs font-medium text-foreground"
                    >
                      Exploratory
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Be more aggressive about skipping or reordering questions
                      so you can chase emerging themes and stories faster.
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          These settings are stored in this browser and used by the Interview
          page and the AI endpoints to shape your scripts and in-session
          behavior.
        </p>
      </div>
    </Layout>
  );
};

export default Settings;
