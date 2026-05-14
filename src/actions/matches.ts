"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "./auth";

export async function saveMatchNoteAction(
  matchId: string,
  side: "home" | "away",
  note: string,
): Promise<ActionState> {
  if (note.length > 300) return { error: "Max 300 tecken" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("id, home_team_id, away_team_id, status")
    .eq("id", matchId)
    .single();
  if (!match) return { error: "Matchen hittades inte" };
  if (match.status !== "played") return { error: "Bara avslutade matcher kan kommenteras" };

  const teamId = side === "home" ? match.home_team_id : match.away_team_id;
  const { data: cap } = await admin
    .from("team_members")
    .select("team_id")
    .eq("profile_id", user.id)
    .eq("role", "captain")
    .eq("team_id", teamId)
    .single();
  if (!cap) return { error: "Bara captain kan lämna notering" };

  const field = side === "home" ? "home_note" : "away_note";
  const { error } = await admin
    .from("matches")
    .update({ [field]: note.trim() || null })
    .eq("id", matchId);

  if (error) return { error: error.message };
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}

export async function requestBibAction(
  matchId: string,
  side: "home" | "away",
): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  // Kontrollera att användaren är captain i rätt lag
  const { data: match } = await admin
    .from("matches")
    .select("id, home_team_id, away_team_id, bib_request")
    .eq("id", matchId)
    .single();
  if (!match) return { error: "Matchen hittades inte" };

  const teamId = side === "home" ? match.home_team_id : match.away_team_id;
  const { data: cap } = await admin
    .from("team_members")
    .select("team_id")
    .eq("profile_id", user.id)
    .eq("role", "captain")
    .eq("team_id", teamId)
    .single();
  if (!cap) return { error: "Bara captain kan skicka denna förfrågan" };

  // Om motsatt sida redan begärt → sätt "both"
  const currentRequest = match.bib_request;
  let newRequest: "home" | "away" | "both" = side;
  if (currentRequest && currentRequest !== side) newRequest = "both";

  const { error } = await admin
    .from("matches")
    .update({ bib_request: newRequest })
    .eq("id", matchId);

  if (error) return { error: error.message };
  revalidatePath(`/matches/${matchId}`);
  revalidatePath("/admin");
  return { ok: true };
}
