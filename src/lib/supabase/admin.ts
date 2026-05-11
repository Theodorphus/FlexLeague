import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Service-role-klient. Kringgår RLS.
 * ANVÄND ENDAST i server-kod, ALDRIG i komponenter som kan renderas i klient.
 * Reserverat för: matchmaking-jobb, ELO-uppdateringar, trigger-liknande logik.
 */
export function createSupabaseAdminClient() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY saknas. Krävs för admin-operationer."
    );
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
