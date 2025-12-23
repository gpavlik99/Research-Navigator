// src/main.tsx

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "@/index.css";

import LandingPage from "@/pages/Landing";
import ProjectsPage from "@/pages/Projects";
import PersonasPage from "@/pages/Personas";
import InterviewPage from "@/pages/Interview";
import SessionsPage from "@/pages/Sessions";
import InsightsPage from "@/pages/Insights";
import SessionDetailPage from "@/pages/SessionDetail";
import SettingsPage from "@/pages/Settings";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* 👇 Home now shows the landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Projects section (project briefs) */}
        <Route path="/projects" element={<ProjectsPage />} />

        {/* Personas list + creation */}
        <Route path="/personas" element={<PersonasPage />} />

        {/* Live interview guide */}
        <Route path="/interview" element={<InterviewPage />} />

        {/* Sessions list */}
        <Route path="/sessions" element={<SessionsPage />} />

        {/* Single session detail with full Q&A */}
        <Route path="/session/:sessionId" element={<SessionDetailPage />} />

        {/* Insights */}
        <Route path="/insights" element={<InsightsPage />} />

        {/* Settings page */}
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
