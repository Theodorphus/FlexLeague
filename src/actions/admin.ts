"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createVenueSlotSchema } from "@/lib/validation";
import { ADMIN_EMAIL } from "@/lib/env";
import type { ActionState } from "./auth";

async function requireAdmin(): Promise<{ userId: string } | { error: string }> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email !== ADMIN_EMAIL) return { error: "Åtkomst nekad" };
  return { userId: user.id };
}

export async function createVenueSlotAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const parsed = createVenueSlotSchema.safeParse({
    venueName:    formData.get("venueName"),
    venueAddress: formData.get("venueAddress") || undefined,
    scheduledAt:  formData.get("scheduledAt"),
    format:       formData.get("format"),
    tier:         formData.get("tier") || undefined,
    city:         formData.get("city") || undefined,
    notes:        formData.get("notes") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("venue_slots").insert({
    venue_name:    parsed.data.venueName,
    venue_address: parsed.data.venueAddress || null,
    scheduled_at:  parsed.data.scheduledAt,
    format:        parsed.data.format,
    tier:          parsed.data.tier ?? null,
    city:          parsed.data.city || null,
    notes:         parsed.data.notes || null,
    created_by:    auth.userId,
    status:        "open",
  });

  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function setMatchColorsAction(
  matchId: string,
  homeColor: string,
  awayColor: string,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const COLORS = ["white","black","red","blue","yellow","green","orange","purple","bib"];
  if (!COLORS.includes(homeColor) || !COLORS.includes(awayColor))
    return { error: "Ogiltig färg" };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("matches")
    .update({ home_color: homeColor, away_color: awayColor })
    .eq("id", matchId);

  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}

export async function deleteVenueSlotAction(slotId: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("venue_slots").update({ status: "cancelled" }).eq("id", slotId);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
