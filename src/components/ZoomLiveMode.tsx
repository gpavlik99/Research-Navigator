import { useEffect, useMemo, useRef, useState } from "react";
import ZoomVideo from "@zoom/videosdk";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Mic, MicOff, Video, VideoOff, Sparkles, X } from "lucide-react";

type LiveModeRole = "host" | "participant";

type Props = {
  sessionName: string;
  role: LiveModeRole;
  displayName: string;
  context: {
    projectName?: string;
    projectGoals?: string;
    personaName?: string;
    personaSummary?: string;
    mustCover?: string;
  };
  onEnd: () => void;
};

type Suggestion = { text: string; reason?: string; tags?: string[] };

const ZOOM_LIVE_AI_ENABLED_KEY = "personaPathfinder_zoomLive_aiEnabled";
const ZOOM_LIVE_AI_INTERVAL_KEY = "personaPathfinder_zoomLive_aiIntervalSec";

export default function ZoomLiveMode({
  sessionName,
  role,
  displayName,
  context,
  onEnd,
}: Props) {
  const clientRef = useRef<any>(null);
  const mediaStreamRef = useRef<any>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const [status, setStatus] = useState<
    "idle" | "joining" | "joined" | "error" | "leaving"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);

  const [transcript, setTranscript] = useState<string>("");
  const [latestCaption, setLatestCaption] = useState<string>("");

  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  const [aiIntervalSec, setAiIntervalSec] = useState<number>(8);
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [aiNotes, setAiNotes] = useState<string>("");

  const isHost = role === "host";

  useEffect(() => {
    try {
      const enabledRaw = window.localStorage.getItem(ZOOM_LIVE_AI_ENABLED_KEY);
      if (enabledRaw === "false") setAiEnabled(false);
      const intervalRaw = window.localStorage.getItem(ZOOM_LIVE_AI_INTERVAL_KEY);
      if (intervalRaw) {
        const n = parseInt(intervalRaw, 10);
        if (!Number.isNaN(n) && n >= 4 && n <= 60) setAiIntervalSec(n);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ZOOM_LIVE_AI_ENABLED_KEY, String(aiEnabled));
      window.localStorage.setItem(
        ZOOM_LIVE_AI_INTERVAL_KEY,
        String(aiIntervalSec)
      );
    } catch {
      // ignore
    }
  }, [aiEnabled, aiIntervalSec]);

  const joinUrl = useMemo(() => {
    // Helpful for testing: open this link in another browser/device as the participant.
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = new URL(origin + "/interview");
    url.searchParams.set("zoomSession", sessionName);
    url.searchParams.set("zoomRole", "participant");
    url.searchParams.set("personaName", context.personaName || "Participant");
    return url.toString();
  }, [sessionName, context.personaName]);

  async function fetchSignature(roleType: 0 | 1) {
    const res = await fetch("/api/zoom-signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionName,
        userIdentity: displayName,
        role: roleType,
      }),
    });

    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // ignore
    }

    if (!res.ok || !data?.ok || !data?.signature) {
      throw new Error(data?.details || data?.error || text || "Signature failed");
    }
    return data.signature as string;
  }

  async function join() {
    setStatus("joining");
    setError(null);

    try {
      const client = ZoomVideo.createClient();
      clientRef.current = client;

      // Init: use the defaults that work for most web builds.
      // Note: language is used for some UI strings; it does NOT force transcription language.
      await client.init("en-US", "Global", { patchJsMedia: true });

      const signature = await fetchSignature(isHost ? 1 : 0);

      await client.join(sessionName, signature, displayName);
      mediaStreamRef.current = client.getMediaStream();

      setStatus("joined");

      // Attach caption event listener.
      client.on("caption-message", (payload: any) => {
        const text = String(payload?.text || "").trim();
        if (!text) return;
        setLatestCaption(text);
        setTranscript((prev) => {
          const next = prev ? prev + "\n" + text : text;
          // Keep it bounded so we don't explode memory.
          const lines = next.split("\n");
          return lines.slice(-250).join("\n");
        });
      });

      // Host can start LTT.
      if (isHost) {
        try {
          const ltt = client.getLiveTranscriptionClient();
          await ltt.startLiveTranscription();
        } catch (e: any) {
          console.warn(
            "[ZoomLiveMode] Live transcription couldn't be started. Ensure LTT is enabled on your Video SDK account.",
            e
          );
        }
      }

      // Auto-start audio for host (still requires user gesture: this join() is the gesture).
      try {
        await mediaStreamRef.current?.startAudio();
        setMicOn(true);
      } catch {
        setMicOn(false);
      }

      // Optional: start camera and attach local video.
      // If this fails (permissions), we still keep transcript/suggestions working.
      try {
        await mediaStreamRef.current?.startVideo();
        setCamOn(true);
        const userId = client.getCurrentUserInfo()?.userId;
        if (userId && videoElRef.current) {
          // attachVideo renders into a provided element.
          await mediaStreamRef.current?.attachVideo(userId, videoElRef.current);
        }
      } catch {
        setCamOn(false);
      }
    } catch (e: any) {
      console.error("[ZoomLiveMode] join failed", e);
      setError(e?.message ?? String(e));
      setStatus("error");
    }
  }

  async function leave() {
    setStatus("leaving");
    try {
      const client = clientRef.current;
      const stream = mediaStreamRef.current;

      try {
        if (stream) {
          if (camOn) {
            const userId = client?.getCurrentUserInfo()?.userId;
            if (userId && videoElRef.current) {
              try {
                await stream.detachVideo(userId);
              } catch {
                // ignore
              }
            }
            try {
              await stream.stopVideo();
            } catch {
              // ignore
            }
          }
          if (micOn) {
            try {
              await stream.stopAudio();
            } catch {
              // ignore
            }
          }
        }
      } finally {
        try {
          client?.off?.("caption-message");
        } catch {
          // ignore
        }
        try {
          await client?.leave?.();
        } catch {
          // ignore
        }
      }
    } finally {
      setMicOn(false);
      setCamOn(false);
      clientRef.current = null;
      mediaStreamRef.current = null;
      setStatus("idle");
      onEnd();
    }
  }

  async function toggleMic() {
    const stream = mediaStreamRef.current;
    if (!stream) return;
    try {
      if (micOn) {
        await stream.stopAudio();
        setMicOn(false);
      } else {
        await stream.startAudio();
        setMicOn(true);
      }
    } catch (e: any) {
      console.warn("[ZoomLiveMode] toggleMic failed", e);
    }
  }

  async function toggleCam() {
    const client = clientRef.current;
    const stream = mediaStreamRef.current;
    if (!stream || !client) return;
    const userId = client.getCurrentUserInfo()?.userId;
    try {
      if (camOn) {
        if (userId && videoElRef.current) {
          try {
            await stream.detachVideo(userId);
          } catch {
            // ignore
          }
        }
        await stream.stopVideo();
        setCamOn(false);
      } else {
        await stream.startVideo();
        setCamOn(true);
        if (userId && videoElRef.current) {
          await stream.attachVideo(userId, videoElRef.current);
        }
      }
    } catch (e: any) {
      console.warn("[ZoomLiveMode] toggleCam failed", e);
    }
  }

  async function runAiSuggest(nowTranscript?: string) {
    if (!aiEnabled) return;
    if (aiBusy) return;

    const t = (nowTranscript ?? transcript).trim();
    if (!t) return;

    setAiBusy(true);
    try {
      const res = await fetch("/api/live-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: t.slice(-9000),
          context,
        }),
      });

      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        // ignore
      }

      if (!res.ok || !data?.ok) {
        console.warn("[ZoomLiveMode] live-suggest failed", text);
        return;
      }

      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      setAiNotes(
        `Updated ${new Date().toLocaleTimeString()} • ${Array.isArray(data.suggestions) ? data.suggestions.length : 0} suggestions`
      );
    } finally {
      setAiBusy(false);
    }
  }

  // Periodic AI suggestions based on the rolling transcript.
  useEffect(() => {
    if (status !== "joined") return;
    if (!aiEnabled) return;

    const id = window.setInterval(() => {
      runAiSuggest();
    }, aiIntervalSec * 1000);

    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, aiEnabled, aiIntervalSec]);

  // Immediately “nudge” AI when we receive a new caption and we're idle.
  useEffect(() => {
    if (status !== "joined") return;
    if (!aiEnabled) return;
    if (!latestCaption) return;

    // Debounce-ish: only run if not already busy.
    if (!aiBusy) {
      void runAiSuggest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestCaption]);

  // Auto-cleanup if parent unmounts.
  useEffect(() => {
    return () => {
      try {
        const client = clientRef.current;
        if (client?.getSessionInfo?.()) {
          void client.leave();
        }
      } catch {
        // ignore
      }
    };
  }, []);

  return (
    <Card className="border border-border/70 bg-card/90 p-3">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Live Mode (Zoom)</h3>
              <Badge variant="outline" className="text-[10px]">
                {isHost ? "Host" : "Participant"}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  status === "joined"
                    ? "border-emerald-500/60 text-emerald-700 dark:text-emerald-300"
                    : ""
                )}
              >
                {status === "joined"
                  ? "Connected"
                  : status === "joining"
                  ? "Joining…"
                  : status === "error"
                  ? "Error"
                  : "Not connected"}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Session: <span className="font-medium text-foreground">{sessionName}</span>
            </p>
            {isHost && (
              <p className="text-[11px] text-muted-foreground">
                Participant join link: <span className="break-all">{joinUrl}</span>
              </p>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 px-2"
            onClick={() => void leave()}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {status === "idle" || status === "error" ? (
          <div className="flex flex-col gap-2">
            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2">
                <p className="text-[11px] text-destructive">{error}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Common causes: missing <code>ZOOM_VIDEO_SDK_KEY</code>/<code>ZOOM_VIDEO_SDK_SECRET</code>,
                  or Live Transcription add-on not enabled for your Video SDK account.
                </p>
              </div>
            )}
            <Button
              type="button"
              className="h-8 px-3 text-xs w-fit"
              onClick={() => void join()}
              disabled={status === "joining"}
            >
              {status === "joining" ? "Joining…" : "Join live session"}
            </Button>
          </div>
        ) : null}

        {status === "joined" ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Left: local video + controls */}
            <div className="flex flex-col gap-2">
              <div className="rounded-md border border-border/70 bg-muted/30 p-2">
                <video
                  ref={videoElRef}
                  className="w-full rounded-md bg-black/90 aspect-video"
                  autoPlay
                  playsInline
                  muted
                />
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 px-2 text-xs"
                    onClick={() => void toggleMic()}
                  >
                    {micOn ? (
                      <>
                        <Mic className="mr-1 h-4 w-4" /> Mic
                      </>
                    ) : (
                      <>
                        <MicOff className="mr-1 h-4 w-4" /> Mic
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 px-2 text-xs"
                    onClick={() => void toggleCam()}
                  >
                    {camOn ? (
                      <>
                        <Video className="mr-1 h-4 w-4" /> Cam
                      </>
                    ) : (
                      <>
                        <VideoOff className="mr-1 h-4 w-4" /> Cam
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant={aiEnabled ? "default" : "outline"}
                    className="h-8 px-2 text-xs"
                    onClick={() => setAiEnabled((v) => !v)}
                  >
                    <Sparkles className="mr-1 h-4 w-4" />
                    AI
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 px-2 text-xs"
                    onClick={() => void runAiSuggest()}
                    disabled={!aiEnabled || aiBusy}
                  >
                    {aiBusy ? "Thinking…" : "Refresh"}
                  </Button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <label className="text-[11px] text-muted-foreground">
                    AI interval
                  </label>
                  <input
                    className="h-7 w-20 rounded-md border border-border bg-background px-2 text-xs"
                    type="number"
                    min={4}
                    max={60}
                    value={aiIntervalSec}
                    onChange={(e) => setAiIntervalSec(Number(e.target.value || 8))}
                  />
                  <span className="text-[11px] text-muted-foreground">seconds</span>
                </div>
              </div>

              <div className="rounded-md border border-border/70 bg-card p-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Live transcript</p>
                  <p className="text-[10px] text-muted-foreground">
                    {transcript ? `${transcript.split("\n").length} lines` : ""}
                  </p>
                </div>
                <Textarea
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Transcription will appear here once enabled in the Zoom session."
                  rows={10}
                  className="mt-2 font-mono text-[11px]"
                />
              </div>
            </div>

            {/* Right: AI suggestions */}
            <div className="flex flex-col gap-2">
              <div className="rounded-md border border-border/70 bg-card p-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold">AI suggested next questions</p>
                    <p className="text-[11px] text-muted-foreground">
                      Grounded in the live transcript + your project goals.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {aiNotes || ""}
                  </Badge>
                </div>

                <div className="mt-2 space-y-2">
                  {suggestions.length === 0 ? (
                    <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                      <p className="text-[11px] text-muted-foreground">
                        No suggestions yet. Talk for a moment, then click Refresh.
                      </p>
                    </div>
                  ) : (
                    suggestions.map((s, idx) => (
                      <div
                        key={`${idx}-${s.text}`}
                        className="rounded-md border border-border/60 bg-background px-3 py-2"
                      >
                        <p className="text-xs text-foreground">{s.text}</p>
                        {s.reason ? (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {s.reason}
                          </p>
                        ) : null}
                        {Array.isArray(s.tags) && s.tags.length ? (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {s.tags.slice(0, 6).map((t) => (
                              <Badge
                                key={t}
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {t}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
