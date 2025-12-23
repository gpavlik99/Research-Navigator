// src/lib/supabaseServer.ts

import { createClient, SupabaseClient } from "@supabase/supabase-js";

// We try a couple of environment variable names so it works in both local + Vercel
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "";

// Optional: anon key (sometimes useful as a fallback)
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";

// Basic safety checks – you can relax these if you prefer
if (!SUPABASE_URL) {
  console.warn(
    "[supabaseServer] SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL is not set. Supabase admin client will not work."
  );
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "[supabaseServer] SUPABASE_SERVICE_ROLE_KEY is not set. Using anon key fallback if available. RLS-protected operations may fail."
  );
}

const effectiveKey = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

let adminClient: SupabaseClient | null = null;

if (SUPABASE_URL && effectiveKey) {
  adminClient = createClient(SUPABASE_URL, effectiveKey, {
    auth: {
      persistSession: false,
    },
  });
} else {
  console.warn(
    "[supabaseServer] Supabase client not fully configured (missing URL or key)."
  );
}

// 🔹 Main admin client export
export const supabaseAdminClient = adminClient as SupabaseClient;

// 🔹 Backwards-compat alias for any older code that imported `supabase`
export const supabase = supabaseAdminClient;

// 🔹 Backwards-compat alias for any code that imported `supabaseServer`
export const supabaseServer = supabaseAdminClient;
