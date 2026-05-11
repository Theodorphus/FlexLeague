import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/lib/env";

/**
 * Drizzle-klient över Supabase Postgres. Använder service-role-anslutning
 * (DATABASE_URL pekar på den poolade Postgres-instansen). RLS kringgås
 * eftersom anslutningen sker som postgres-user — använd ENDAST för
 * operationer som behöver elevated privileges (matchmaking, ELO-jobb,
 * admin-vyer). För användarinitierad data, använd Supabase-klienten.
 */
const globalForDb = globalThis as unknown as { _pg?: ReturnType<typeof postgres> };

const queryClient =
  globalForDb._pg ??
  postgres(env.DATABASE_URL ?? "", {
    max: 5,
    prepare: false, // viktigt för Supabase transaction pooler
  });

if (process.env.NODE_ENV !== "production") globalForDb._pg = queryClient;

export const db = drizzle(queryClient, { schema });
export { schema };
