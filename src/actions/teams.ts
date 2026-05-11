"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createTeamSchema, slugify } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function createTeamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createTeamSchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city") || undefined,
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
      name: parsed.data.name,
      slug,
      city: parsed.data.city || null,
      format: parsed.data.format,
      is_open: parsed.data.isOpen,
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

export async function leaveTeamAction(teamId: string): Promise<ActionState> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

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
