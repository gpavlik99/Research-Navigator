import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Persona = {
  id: string;
  name: string;
  role: string;
  goals: string;
  frustrations: string;
  notes: string;
};

const LOCAL_STORAGE_KEY = "personaPathfinder_personas";
const ACTIVE_PERSONA_KEY = "personaPathfinder_activePersonaId";

const defaultPersonas: Persona[] = [
  {
    id: "qa-analyst",
    name: "Jordan – QA Analyst",
    role: "Manual / automation tester on a cross-functional product team.",
    goals:
      "Catch regressions early, keep releases stable, reduce last-minute fire drills.",
    frustrations:
      "Unclear requirements, flaky tests, being pulled in at the end instead of early.",
    notes:
      "Great for interviews focused on test workflow, tooling, and quality culture."
  },
  {
    id: "test-manager",
    name: "Dana – Test Manager",
    role: "QA lead responsible for test strategy and reporting across teams.",
    goals:
      "Improve test coverage, create repeatable processes, give leadership clear quality signals.",
    frustrations:
      "Constant firefighting, lack of standard process, limited visibility into risks.",
    notes:
      "Good for higher-level conversations about maturity and reporting."
  }
];

const Personas = () => {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [activePersonaId, setActivePersonaId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Persona>({
    id: "",
    name: "",
    role: "",
    goals: "",
    frustrations: "",
    notes: ""
  });

  // Load personas from localStorage on first render
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      const active = window.localStorage.getItem(ACTIVE_PERSONA_KEY);

      if (stored) {
        setPersonas(JSON.parse(stored));
      } else {
        // Seed with defaults on first run
        setPersonas(defaultPersonas);
        window.localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify(defaultPersonas)
        );
      }

      if (active) {
        setActivePersonaId(active);
      }
    } catch (e) {
      console.error("Failed to load personas from localStorage", e);
      setPersonas(defaultPersonas);
    }
  }, []);

  // Save personas to localStorage whenever they change
  useEffect(() => {
    try {
      window.localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(personas)
      );
    } catch (e) {
      console.error("Failed to save personas to localStorage", e);
    }
  }, [personas]);

  // Helpers
  const startNewPersona = () => {
    setEditingId(null);
    setForm({
      id: "",
      name: "",
      role: "",
      goals: "",
      frustrations: "",
      notes: ""
    });
  };

  const startEditPersona = (p: Persona) => {
    setEditingId(p.id);
    setForm(p);
  };

  const handleChange = (
    field: keyof Persona,
    value: string
  ) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      alert("Please give this persona a name.");
      return;
    }

    const id =
      form.id && editingId
        ? form.id
        : form.name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();

    const personaToSave: Persona = {
      ...form,
      id
    };

    setPersonas(prev => {
      const existingIndex = prev.findIndex(p => p.id === editingId);
      if (existingIndex >= 0) {
        const copy = [...prev];
        copy[existingIndex] = personaToSave;
        return copy;
      }
      return [...prev, personaToSave];
    });

    setEditingId(id);
  };

  const handleDelete = (id: string) => {
    if (!window.confirm("Delete this persona?")) return;
    setPersonas(prev => prev.filter(p => p.id !== id));
    if (activePersonaId === id) {
      setActivePersonaId(null);
      window.localStorage.removeItem(ACTIVE_PERSONA_KEY);
    }
    if (editingId === id) {
      startNewPersona();
    }
  };

  const handleUseForInterview = (id: string) => {
    setActivePersonaId(id);
    window.localStorage.setItem(ACTIVE_PERSONA_KEY, id);
  };

  const currentEditingLabel = editingId ? "Edit persona" : "New persona";

  const activePersona = personas.find(p => p.id === activePersonaId) || null;

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Personas</h1>
            <p className="text-sm text-muted-foreground">
              Create and manage your user personas, then pick one to use as
              context during interviews.
            </p>
          </div>
          {activePersona && (
            <div className="rounded-lg border px-3 py-2 text-xs text-muted-foreground">
              <div className="font-medium text-xs uppercase tracking-wide">
                Active persona for interviews
              </div>
              <div className="text-sm font-semibold">{activePersona.name}</div>
            </div>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-[2fr,1.6fr]">
          {/* Left: Persona list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                Saved personas
              </h2>
              <Button variant="outline" size="sm" onClick={startNewPersona}>
                New persona
              </Button>
            </div>

            {personas.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-sm text-muted-foreground">
                  No personas yet. Create one on the right to get started.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {personas.map(p => (
                  <Card
                    key={p.id}
                    className={cn(
                      "cursor-pointer border transition-colors",
                      activePersonaId === p.id &&
                        "border-primary/70 bg-primary/5"
                    )}
                    onClick={() => startEditPersona(p)}
                  >
                    <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          {p.name}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {p.role || "No role provided"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={e => {
                            e.stopPropagation();
                            startEditPersona(p);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={
                            activePersonaId === p.id
                              ? "default"
                              : "secondary"
                          }
                          onClick={e => {
                            e.stopPropagation();
                            handleUseForInterview(p.id);
                          }}
                        >
                          {activePersonaId === p.id
                            ? "Using in interview"
                            : "Use in interview"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={e => {
                            e.stopPropagation();
                            handleDelete(p.id);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1 text-xs text-muted-foreground">
                      {p.goals && (
                        <p>
                          <span className="font-semibold">Goals: </span>
                          {p.goals}
                        </p>
                      )}
                      {p.frustrations && (
                        <p>
                          <span className="font-semibold">
                            Frustrations:{" "}
                          </span>
                          {p.frustrations}
                        </p>
                      )}
                      {p.notes && (
                        <p>
                          <span className="font-semibold">Notes: </span>
                          {p.notes}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Right: Persona form */}
          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              {currentEditingLabel}
            </h2>

            <Card>
              <CardContent className="space-y-3 pt-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Name</label>
                  <Input
                    value={form.name}
                    onChange={e => handleChange("name", e.target.value)}
                    placeholder="e.g., Dana – Test Manager"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Role</label>
                  <Textarea
                    value={form.role}
                    onChange={e => handleChange("role", e.target.value)}
                    placeholder="Short description of their role and responsibilities."
                    rows={2}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Goals (what they are trying to achieve)
                  </label>
                  <Textarea
                    value={form.goals}
                    onChange={e => handleChange("goals", e.target.value)}
                    placeholder="What does success look like for them?"
                    rows={2}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Frustrations (pain points)
                  </label>
                  <Textarea
                    value={form.frustrations}
                    onChange={e =>
                      handleChange("frustrations", e.target.value)
                    }
                    placeholder="What gets in their way? What annoys them?"
                    rows={2}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Notes for interviews
                  </label>
                  <Textarea
                    value={form.notes}
                    onChange={e => handleChange("notes", e.target.value)}
                    placeholder="Anything you want the interviewer to keep in mind (tone, topics to explore, good starter questions, etc.)."
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <Button variant="outline" onClick={startNewPersona}>
                    Clear
                  </Button>
                  <Button onClick={handleSave}>
                    {editingId ? "Save changes" : "Add persona"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Tip: set an active persona here, then start an interview. The AI can
          use the persona and their goals/frustrations as extra context.
        </p>
      </div>
    </Layout>
  );
};

export default Personas;
