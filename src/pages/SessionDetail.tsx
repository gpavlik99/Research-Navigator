// src/pages/SessionDetail.tsx

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertCircle, ArrowLeft, Clock, MessageSquare } from "lucide-react";

type SessionAnswer = {
  id: string;
  session_id: string;
  question_id: string;
  question_text: string;
  answer_text: string;
  created_at: string | null;
};

type SessionRecord = {
  id: string;
  title: string;
  project_id: string;
  persona_id: string | null;
  created_at: string | null;
  session_answers: SessionAnswer[];
};

type ApiResponse =
  | { ok: true; session: SessionRecord }
  | { ok?: false; error: string; details?: string };

const SessionDetailPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();

  const [session, setSession] = useState<SessionRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setErrorMessage("No session id provided in the URL.");
      setIsLoading(false);
      return;
    }

    const loadSession = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      setDebugMessage(null);

      try {
        const res = await fetch(
          `/api/session-detail?id=${encodeURIComponent(sessionId)}`
        );
        const text = await res.text();

        let data: ApiResponse | null = null;
        try {
          data = text ? (JSON.parse(text) as ApiResponse) : null;
        } catch {
          // not JSON
        }

        if (!res.ok || !data || data.ok === false || "error" in data) {
          setErrorMessage(
            data && "error" in data && data.error
              ? data.error
              : "We couldn’t load this session. Please check your API/Supabase setup."
          );
          setDebugMessage(
            data
              ? JSON.stringify(data, null, 2)
              : text || `HTTP ${res.status}`
          );
          setSession(null);
          return;
        }

        setSession(data.session);
      } catch (err: any) {
        console.error("[SessionDetail] Unexpected error:", err);
        setErrorMessage("Unexpected error while loading this session.");
        setDebugMessage(err?.message || String(err));
        setSession(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, [sessionId]);

  const formatDateTime = (iso: string | null) => {
    if (!iso) return "Unknown";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  const sortedAnswers: SessionAnswer[] =
    session?.session_answers
      ?.slice()
      .sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return aTime - bTime;
      }) || [];

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HEADER */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <MessageSquare className="h-3 w-3" />
                Session detail
              </div>
              <h1 className="text-lg font-semibold text-foreground">
                {session ? session.title : "Interview session"}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Full question-and-answer transcript for this interview.
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 text-right">
              <Link
                to="/sessions"
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
              >
                <ArrowLeft className="h-3 w-3" />
                Back to sessions
              </Link>
              {session && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{formatDateTime(session.created_at)}</span>
                </div>
              )}
              {session?.persona_id && (
                <Badge
                  variant="outline"
                  className="border-border/70 bg-card/60 text-[10px]"
                >
                  Persona: {session.persona_id}
                </Badge>
              )}
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="mx-auto max-w-5xl px-6 py-6 space-y-4">
          {/* Error */}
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

          {/* Loading */}
          {isLoading && (
            <p className="text-xs text-muted-foreground">
              Loading session details…
            </p>
          )}

          {/* No session */}
          {!isLoading && !session && !errorMessage && (
            <Card className="border border-dashed border-border/60 bg-card/70 p-4 text-xs text-muted-foreground">
              We couldn’t find a session for this id.
            </Card>
          )}

          {/* Session Q&A */}
          {session && (
            <Card className="border border-border/70 bg-card/90 p-3">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Session ID
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {session.id}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-muted-foreground">
                    Project ID
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {session.project_id}
                  </p>
                </div>
              </div>

              <div className="mt-2 border-t border-border/60 pt-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Questions & answers
                </p>
                {sortedAnswers.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    No answers were recorded for this session.
                  </p>
                ) : (
                  <ScrollArea className="max-h-[480px]">
                    <div className="space-y-3 pb-3">
                      {sortedAnswers.map((a, idx) => (
                        <div
                          key={a.id}
                          className="rounded-md border border-border/60 bg-background/60 p-2"
                        >
                          <p className="text-[10px] font-semibold text-foreground">
                            Q{idx + 1}: {a.question_text}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted-foreground">
                            {a.answer_text}
                          </p>
                          {a.created_at && (
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              Answered at: {formatDateTime(a.created_at)}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            </Card>
          )}
        </main>
      </div>
    </Layout>
  );
};

export default SessionDetailPage;
