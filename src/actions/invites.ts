"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "./auth";

export async function invitePlayerAction(
  queueId: string,
  username: string,
): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  if (!username.trim()) return { error: "Ange ett användarnamn" };

  const admin = createSupabaseAdminClient();

  // Verifiera att kö-raden tillhör den inloggade
  const { data: queueRow } = await admin
    .from("match_queue")
    .select("id, kind, created_by")
    .eq("id", queueId)
    .single();
  if (!queueRow) return { error: "Kö-rad hittades inte" };
  if (queueRow.created_by !== user.id) return { error: "Inte din kö-rad" };
  if (queueRow.kind !== "group") return { error: "Inbjudningar gäller bara grupp-anmälningar" };

  // Hitta invitee via användarnamn
  const { data: invitee } = await admin
    .from("profiles")
    .select("id, display_name")
    .eq("username", username.toLowerCase().trim())
    .single();
  if (!invitee) return { error: `Ingen spelare med användarnamnet "${username}" hittades` };
  if (invitee.id === user.id) return { error: "Du kan inte bjuda in dig själv" };

  const { error } = await admin.from("team_invites").insert({
    queue_id:   queueId,
    invited_by: user.id,
    invitee_id: invitee.id,
    expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
  });

  if (error) {
    if (error.code === "23505") return { error: `${invitee.display_name} är redan inbjuden` };
    return { error: error.message };
  }

  revalidatePath("/queue");
  return { ok: true };
}

export async function respondInviteAction(
  inviteId: string,
  accept: boolean,
): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { error } = await supabase
    .from("team_invites")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", inviteId)
    .eq("invitee_id", user.id)
    .eq("status", "pending");

  if (error) return { error: error.message };
  revalidatePath("/queue");
  revalidatePath("/dashboard");
  return { ok: true };
}
