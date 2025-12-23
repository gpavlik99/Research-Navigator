import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Layout from "@/components/Layout";
import {
  Brain,
  Users,
  Zap,
  BarChart3,
  MessageSquare,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

const Index = () => {
  const features = [
    {
      icon: Brain,
      title: "AI-Powered Interviews",
      description:
        "Smart question selection based on persona and real-time conversation context",
    },
    {
      icon: Users,
      title: "Persona Management",
      description:
        "Create and manage detailed personas to tailor interview approaches",
    },
    {
      icon: Zap,
      title: "Dynamic Branching",
      description:
        "Automatically probe deeper or skip redundant questions based on responses",
    },
    {
      icon: BarChart3,
      title: "Pattern Detection",
      description:
        "Identify themes and insights across multiple interview sessions",
    },
    {
      icon: MessageSquare,
      title: "Two Modes",
      description:
        "Moderated co-pilot for researchers and self-serve for participants",
    },
    {
      icon: Clock,
      title: "Time Management",
      description:
        "Smart pacing to ensure you cover critical topics within time limits",
    },
  ];

  const benefits = [
    "Run more insightful interviews with less preparation",
    "Never miss important follow-up questions",
    "Automatically adapt to each participant's context",
    "Generate summaries and insights instantly",
    "Spot patterns across personas and sessions",
  ];

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-6 py-12">
        {/* Hero Section */}
        <div className="mb-16 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary-light px-4 py-2 text-sm font-medium text-primary">
            <Zap className="h-4 w-4" />
            AI Co-Pilot for User Research
          </div>
          <h1 className="mb-4 text-5xl font-bold text-foreground">
            Conduct Better
            <span className="block text-primary">User Interviews</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
            An intelligent assistant that helps you run dynamic, persona-driven
            interviews. Automatically asks the right questions, probes deeper
            when needed, and generates actionable insights.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/setup">
              <Button size="lg" className="gap-2">
                Start New Session
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/sessions">
              <Button size="lg" variant="outline">
                View Past Sessions
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mb-16">
          <h2 className="mb-8 text-center text-3xl font-bold text-foreground">
            Everything You Need
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="border border-border bg-card p-6 transition-all hover:shadow-lg"
                >
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary-light">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Benefits Section */}
        <Card className="border border-border bg-accent p-8">
          <h2 className="mb-6 text-2xl font-bold text-foreground">
            Why Research Buddy?
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
                <p className="text-foreground">{benefit}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <h2 className="mb-4 text-3xl font-bold text-foreground">
            Ready to transform your user research?
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            Set up your first interview in minutes
          </p>
          <Link to="/setup">
            <Button size="lg" className="gap-2">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
};

export default Index;
