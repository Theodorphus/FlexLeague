"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { joinQueueSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function joinQueueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const rawDays  = formData.get("availabilityDays");
  const rawTimes = formData.get("timeOfDay");
  const rawSize  = formData.get("groupSize");

  let availabilityDays: string[] = [];
  let timeOfDay: string[]        = [];
  try {
    availabilityDays = rawDays  ? JSON.parse(rawDays as string)  : [];
    timeOfDay        = rawTimes ? JSON.parse(rawTimes as string) : [];
  } catch {
    return { error: "Ogiltigt formulärdata" };
  }

  const parsed = joinQueueSchema.safeParse({
    kind:             formData.get("kind"),
    teamId:           formData.get("teamId") || undefined,
    format:           formData.get("format"),
    tier:             formData.get("tier"),
    availabilityDays,
    timeOfDay,
    groupSize:        rawSize ? parseInt(rawSize as string, 10) : undefined,
    preferredArea:    (formData.get("preferredArea") as string) || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  // Dubbelkoll: redan i kön med samma lag/kind?
  const existingQuery = supabase
    .from("match_queue")
    .select("id")
    .eq("created_by", user.id)
    .eq("status", "waiting")
    .eq("kind", parsed.data.kind);

  if (parsed.data.teamId) {
    existingQuery.eq("team_id", parsed.data.teamId);
  }

  const { data: existing } = await existingQuery.limit(1);
  if (existing?.length) return { error: "Du har redan en aktiv kö-anmälan med detta lag/format" };

  const { error } = await supabase.from("match_queue").insert({
    kind:              parsed.data.kind,
    team_id:           parsed.data.teamId ?? null,
    created_by:        user.id,
    format:            parsed.data.format,
    tier:              parsed.data.tier,
    availability_days: parsed.data.availabilityDays,
    time_of_day:       parsed.data.timeOfDay,
    group_size:        parsed.data.groupSize ?? null,
    preferred_city:    parsed.data.preferredArea ?? null,
    status:            "waiting",
  });

  if (error) return { error: error.message };
  revalidatePath("/queue");
  return { ok: true };
}

export async function leaveQueueAction(queueId: string): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  // Ägarskaps-check: bara skaparen kan lämna
  const { error } = await supabase
    .from("match_queue")
    .update({ status: "cancelled" })
    .eq("id", queueId)
    .eq("created_by", user.id);

  if (error) return { error: error.message };
  revalidatePath("/queue");
  return { ok: true };
}
