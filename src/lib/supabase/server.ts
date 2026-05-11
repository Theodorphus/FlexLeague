import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";

/**
 * Supabase-klient för Server Components, Server Actions och Route Handlers.
 * Använder cookies från next/headers så RLS får rätt auth-context.
 */
export function createSupabaseServerClient() {
  const cookieStore = cookies();
  return createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(toSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            toSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Anrop från Server Component – cookies kan inte sättas där.
            // Middleware sköter session-refresh, så detta är ofarligt.
          }
        },
      },
    }
  );
}
