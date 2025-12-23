import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type Persona = {
  id: string;
  name: string;
  role: string;
  goals: string;
  frustrations: string;
  notes: string;
};

const PERSONA_STORAGE_KEY = "personaPathfinder_personas";
const ACTIVE_PERSONA_KEY = "personaPathfinder_activePersonaId";

const Setup = () => {
  const navigate = useNavigate();

  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(
    null
  );

  // New persona form state
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newGoals, setNewGoals] = useState("");
  const [newFrustrations, setNewFrustrations] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;

      const raw = window.localStorage.getItem(PERSONA_STORAGE_KEY);
      const stored: Persona[] = raw ? JSON.parse(raw) : [];
      setPersonas(stored);

      // if there is at least one persona, preselect the first one
      if (stored.length > 0 && !selectedPersonaId) {
        setSelectedPersonaId(stored[0].id);
      }
    } catch (e) {
      console.error("Failed to load personas in Setup page", e);
      setPersonas([]);
    }
  }, [selectedPersonaId]);

  const handleAddPersona = () => {
    setFormError(null);

    if (!newName.trim() || !newRole.trim()) {
      setFormError("Please provide at least a name and role for the persona.");
      return;
    }

    const persona: Persona = {
      id: `persona_${Date.now()}`,
      name: newName.trim(),
      role: newRole.trim(),
      goals: newGoals.trim(),
      frustrations: newFrustrations.trim(),
      notes: newNotes.trim(),
    };

    try {
      if (typeof window === "undefined") return;

      const updated = [...personas, persona];
      window.localStorage.setItem(
        PERSONA_STORAGE_KEY,
        JSON.stringify(updated)
      );
      setPersonas(updated);

      // Select the new persona
      setSelectedPersonaId(persona.id);

      // clear form
      setNewName("");
      setNewRole("");
      setNewGoals("");
      setNewFrustrations("");
      setNewNotes("");
    } catch (e) {
      console.error("Failed to save new persona", e);
      setFormError("Something went wrong saving this persona. Please try again.");
    }
  };

  const handleStartInterview = () => {
    if (!selectedPersonaId) {
      setFormError("Please select a persona, or create one first.");
      return;
    }

    try {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(ACTIVE_PERSONA_KEY, selectedPersonaId);
      navigate("/interview");
    } catch (e) {
      console.error("Failed to set active persona", e);
      setFormError("Something went wrong starting the interview. Please try again.");
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">New Interview Session</h1>
          <p className="text-sm text-muted-foreground">
            Choose a persona for this session or create a new one on the fly,
            then jump straight into your interview.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[1.3fr,1.2fr]">
          {/* Left: Select existing persona and start interview */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  1. Select a persona for this interview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                {personas.length === 0 ? (
                  <p>
                    You don&apos;t have any personas yet. Use the form on the
                    right to add your first persona for this interview.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p>
                      Pick the persona that best matches the participant you&apos;re
                      about to interview.
                    </p>
                    <div className="space-y-2">
                      {personas.map((persona) => (
                        <button
                          key={persona.id}
                          type="button"
                          className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-all ${
                            selectedPersonaId === persona.id
                              ? "border-primary bg-primary/5"
                              : "border-border bg-card hover:bg-accent"
                          }`}
                          onClick={() => setSelectedPersonaId(persona.id)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-foreground">
                                {persona.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {persona.role}
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className="text-[10px] capitalize"
                            >
                              Persona
                            </Badge>
                          </div>
                          {persona.goals && (
                            <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                              <span className="font-semibold">Goals: </span>
                              {persona.goals}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  <Button
                    onClick={handleStartInterview}
                    disabled={personas.length === 0}
                  >
                    Start interview
                  </Button>
                </div>
              </CardContent>
            </Card>

            {formError && (
              <p className="text-xs text-red-500">{formError}</p>
            )}
          </div>

          {/* Right: Add new persona inline */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  2. Or create a new persona on the fly
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Use this when you meet a participant who doesn&apos;t fit an
                  existing persona yet. You can reuse this persona in future
                  sessions.
                </p>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Persona name
                  </label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., State QA Lead, Clinic Admin, Program Manager"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Role
                  </label>
                  <Input
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    placeholder="e.g., Quality Lead for Medicaid program"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Goals (optional)
                  </label>
                  <Textarea
                    value={newGoals}
                    onChange={(e) => setNewGoals(e.target.value)}
                    rows={2}
                    placeholder="What are they usually trying to achieve in their work?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Frustrations (optional)
                  </label>
                  <Textarea
                    value={newFrustrations}
                    onChange={(e) => setNewFrustrations(e.target.value)}
                    rows={2}
                    placeholder="What slows them down or creates friction today?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Notes (optional)
                  </label>
                  <Textarea
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    rows={2}
                    placeholder="Any extra context, systems they use, stakeholders they work with, etc."
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <Button type="button" variant="outline" onClick={handleAddPersona}>
                    Add persona
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Setup;
