import { createClient, SupabaseClient } from "@supabase/supabase-js";

// This client uses the SERVICE ROLE key and must only ever be
// imported from server-side code (API route handlers). It is
// never bundled into client components and the key is never
// sent to the browser.
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables. " +
        "Copy .env.example to .env.local and fill them in from your Supabase project settings (Project Settings > API)."
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // IMPORTANT: Next.js patches the global fetch() to add its own caching/
      // deduping layer. On Vercel this has been known to intermittently
      // corrupt or mix up concurrent outgoing requests to external APIs like
      // Supabase's PostgREST endpoint — surfacing as random PGRST125 "Invalid
      // path" errors on totally unrelated tables/queries that work fine most
      // of the time. Passing cache: "no-store" explicitly opts every Supabase
      // request out of that layer.
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { ...init, cache: "no-store" })
    }
  });
  return client;
}
