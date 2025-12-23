import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Index from "./pages/Index";
import Setup from "./pages/Setup";
import Interview from "./pages/Interview";
import Sessions from "./pages/Sessions";
import Personas from "./pages/Personas";
import Insights from "./pages/Insights";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Projects from "./pages/Projects"; // 👈 NEW

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Home / Landing */}
          <Route path="/" element={<Index />} />

          {/* Core flow */}
          <Route path="/setup" element={<Setup />} />
          <Route path="/interview" element={<Interview />} />
          <Route path="/sessions" element={<Sessions />} />

          {/* Supporting pages */}
          <Route path="/projects" element={<Projects />} /> {/* 👈 NEW */}
          <Route path="/personas" element={<Personas />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/settings" element={<Settings />} />

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
