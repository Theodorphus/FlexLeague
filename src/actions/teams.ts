"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createTeamSchema, slugify } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function createTeamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createTeamSchema.safeParse({
    name:   formData.get("name"),
    city:   formData.get("city") || undefined,
    format: formData.get("format"),
    isOpen: formData.get("isOpen") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const baseSlug = slugify(parsed.data.name);
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data, error } = await supabase
    .from("teams")
    .insert({
      name:       parsed.data.name,
      slug,
      city:       parsed.data.city || null,
      format:     parsed.data.format,
      is_open:    parsed.data.isOpen,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };
  revalidatePath("/teams");
  redirect(`/teams/${data.id}`);
}

export async function joinTeamAction(teamId: string): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { error } = await supabase
    .from("team_members")
    .insert({ team_id: teamId, profile_id: user.id, role: "member" });

  if (error) return { error: error.message };
  revalidatePath(`/teams/${teamId}`);
  revalidatePath("/teams");
  return { ok: true };
}

export async function setTeamColorAction(teamId: string, color: string): Promise<ActionState> {
  const COLORS = ["white","black","red","blue","yellow","green","orange","purple","bib"];
  if (!COLORS.includes(color)) return { error: "Ogiltig färg" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  // Verifiera captain via user-client (respekterar RLS)
  const { data: cap } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("team_id", teamId)
    .eq("profile_id", user.id)
    .eq("role", "captain")
    .single();
  if (!cap) return { error: "Bara captain kan ändra lagfärg" };

  // Admin-client behövs för UPDATE på teams (ingen RLS-policy för captain-update ännu)
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("teams")
    .update({ primary_color: color })
    .eq("id", teamId);

  if (error) return { error: error.message };
  revalidatePath(`/teams/${teamId}`);
  return { ok: true };
}

export async function leaveTeamAction(teamId: string): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  // Captain kan inte lämna om de är ensam captain
  const { data: cap } = await supabase
    .from("team_members")
    .select("role")
    .eq("team_id", teamId)
    .eq("profile_id", user.id)
    .single();

  if (cap?.role === "captain") {
    const { data: captains } = await supabase
      .from("team_members")
      .select("profile_id")
      .eq("team_id", teamId)
      .eq("role", "captain");
    if ((captains?.length ?? 0) <= 1) {
      return { error: "Du är ensam captain — utse en ny captain innan du lämnar laget" };
    }
  }

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("team_id", teamId)
    .eq("profile_id", user.id);

  if (error) return { error: error.message };
  revalidatePath(`/teams/${teamId}`);
  revalidatePath("/teams");
  return { ok: true };
}
