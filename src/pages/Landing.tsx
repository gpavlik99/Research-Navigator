// src/pages/Landing.tsx

import Layout from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  FileText,
  MessageSquare,
  Target,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

const LandingPage = () => {
  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* HERO */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8 md:flex-row md:items-center md:justify-between">
            <div>
              <Badge
                variant="outline"
                className="mb-2 border-primary/40 bg-primary/5 text-[10px] font-semibold uppercase tracking-wide text-primary"
              >
                Persona Pathfinder
              </Badge>
              <h1 className="text-2xl font-semibold text-foreground md:text-3xl">
                Plan better research. Capture better interviews.
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Create projects, define personas, and run guided interviews with
                AI-assisted follow-ups. All your sessions, notes, and insights
                stay organized by project.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to="/projects">
                  <Button size="sm">
                    Start a project
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </Link>
                <Link to="/interview">
                  <Button variant="outline" size="sm">
                    Jump into an interview
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-xs text-muted-foreground md:items-end">
              <div className="flex items-center gap-2">
                <Target className="h-3.5 w-3.5" />
                <span>Focus: structured discovery & workflow interviews</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5" />
                <span>Organize by project & persona</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>AI suggestions to deepen each answer</span>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="mx-auto max-w-5xl px-6 py-6 space-y-4">
          <section className="grid gap-4 md:grid-cols-3">
            {/* Projects */}
            <Card className="flex flex-col justify-between border-border/70 bg-card/90 p-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Target className="h-3.5 w-3.5" />
                  Projects
                </div>
                <h2 className="mt-1 text-sm font-semibold text-foreground">
                  Define the brief & goals
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Capture project goals, who you want to interview, and key
                  questions you&apos;re trying to answer.
                </p>
              </div>
              <div className="mt-3">
                <Link to="/projects">
                  <Button size="xs" variant="outline" className="text-[11px]">
                    Go to Projects
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Personas */}
            <Card className="flex flex-col justify-between border-border/70 bg-card/90 p-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  Personas
                </div>
                <h2 className="mt-1 text-sm font-semibold text-foreground">
                  Capture who you&apos;re talking to
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create personas under each project so you can segment
                  interviews and insights by role.
                </p>
              </div>
              <div className="mt-3">
                <Link to="/personas">
                  <Button size="xs" variant="outline" className="text-[11px]">
                    Manage Personas
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Interviews & Sessions */}
            <Card className="flex flex-col justify-between border-border/70 bg-card/90 p-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  Interviews & Sessions
                </div>
                <h2 className="mt-1 text-sm font-semibold text-foreground">
                  Run guides & review conversations
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Use the live interview guide, save sessions, and come back to
                  review full Q&amp;A later.
                </p>
              </div>
              <div className="mt-3 flex gap-2">
                <Link to="/interview">
                  <Button size="xs" className="text-[11px]">
                    Open Interview Guide
                  </Button>
                </Link>
                <Link to="/sessions">
                  <Button
                    size="xs"
                    variant="outline"
                    className="text-[11px]"
                  >
                    View Sessions
                  </Button>
                </Link>
              </div>
            </Card>
          </section>

          {/* Insights quick link */}
          <section>
            <Card className="flex flex-wrap items-center justify-between gap-3 border-border/70 bg-card/90 p-3">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Ready to look across interviews?
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Use the Insights view to see themes, patterns, and
                  question-level summaries for your active project.
                </p>
              </div>
              <Link to="/insights">
                <Button size="xs" variant="outline" className="text-[11px]">
                  Go to Insights
                </Button>
              </Link>
            </Card>
          </section>
        </main>
      </div>
    </Layout>
  );
};

export default LandingPage;
