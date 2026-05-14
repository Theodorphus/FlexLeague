"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = profileUpdateSchema.safeParse({
    username:    formData.get("username"),
    displayName: formData.get("displayName"),
    city:        formData.get("city") || undefined,
    position:    formData.get("position"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { error } = await supabase
    .from("profiles")
    .update({
      username:     parsed.data.username.toLowerCase(),
      display_name: parsed.data.displayName,
      city:         parsed.data.city || null,
      position:     parsed.data.position,
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") return { error: "Användarnamnet är taget" };
    return { error: error.message };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return { ok: true };
}
