"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { joinQueueSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function joinQueueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = joinQueueSchema.safeParse({
    kind: formData.get("kind"),
    teamId: formData.get("teamId") || undefined,
    format: formData.get("format"),
    tier: formData.get("tier"),
    availableFrom: formData.get("availableFrom") || undefined,
    availableTo: formData.get("availableTo") || undefined,
    preferredCity: formData.get("preferredCity") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { error } = await supabase.from("match_queue").insert({
    kind: parsed.data.kind,
    team_id: parsed.data.teamId ?? null,
    created_by: user.id,
    format: parsed.data.format,
    tier: parsed.data.tier,
    available_from: parsed.data.availableFrom ?? null,
    available_to: parsed.data.availableTo ?? null,
    preferred_city: parsed.data.preferredCity || null,
    status: "waiting",
  });

  if (error) return { error: error.message };
  revalidatePath("/queue");
  return { ok: true };
}

export async function leaveQueueAction(queueId: string): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("match_queue")
    .update({ status: "cancelled" })
    .eq("id", queueId);

  if (error) return { error: error.message };
  revalidatePath("/queue");
  return { ok: true };
}
