"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reportResultSchema } from "@/lib/validation";
import { computeEloUpdates, type EloResult, type PlayerForElo } from "@/lib/elo";
import type { ActionState } from "./auth";

/**
 * Rapportera matchresultat. Endast captain i något av lagen får göra det
 * (RLS säkerställer detta för UPDATE på matches). Vi kör själva ELO-uppdateringen
 * med service-role eftersom elo_history och profiles.elo bara skrivs server-side.
 *
 * Endast 'ranked'-matcher påverkar ELO. Casual-matcher rapporteras men ger
 * inga rating-förändringar.
 */
export async function reportResultAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = reportResultSchema.safeParse({
    matchId: formData.get("matchId"),
    homeScore: Number(formData.get("homeScore")),
    awayScore: Number(formData.get("awayScore")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  // Steg 1: uppdatera matchen via user-client → RLS verifierar captain-rollen.
  const { data: updated, error: uErr } = await userClient
    .from("matches")
    .update({
      home_score: parsed.data.homeScore,
      away_score: parsed.data.awayScore,
      status: "played",
      played_at: new Date().toISOString(),
      reported_by: user.id,
    })
    .eq("id", parsed.data.matchId)
    .select("id, home_team_id, away_team_id, tier")
    .single();

  if (uErr || !updated) return { error: uErr?.message ?? "Kunde inte uppdatera match" };

  // Casual → klart, ingen ELO.
  if (updated.tier !== "ranked") {
    revalidatePath(`/matches/${parsed.data.matchId}`);
    revalidatePath("/matches");
    return { ok: true };
  }

  // Steg 2: hämta spelarna i båda lagen och kör ELO-uppdatering med service-role.
  const admin = createSupabaseAdminClient();
  const { data: members, error: mErr } = await admin
    .from("team_members")
    .select("team_id, profile_id, profiles(elo, matches_played)")
    .in("team_id", [updated.home_team_id, updated.away_team_id]);
  if (mErr || !members) return { error: mErr?.message ?? "Kunde inte hämta lag" };

  const home: PlayerForElo[] = [];
  const away: PlayerForElo[] = [];
  for (const m of members as unknown as Array<{
    team_id: string;
    profile_id: string;
    profiles: { elo: number; matches_played: number } | null;
  }>) {
    const entry: PlayerForElo = {
      profileId: m.profile_id,
      elo: m.profiles?.elo ?? 1200,
      matchesPlayed: m.profiles?.matches_played ?? 0,
    };
    if (m.team_id === updated.home_team_id) home.push(entry);
    else away.push(entry);
  }

  const result: EloResult =
    parsed.data.homeScore > parsed.data.awayScore
      ? "home"
      : parsed.data.homeScore < parsed.data.awayScore
      ? "away"
      : "draw";

  const updates = computeEloUpdates(home, away, result);

  // Persistera elo_history + profile.elo + räkneverk.
  await admin.from("elo_history").insert(
    updates.map((u) => ({
      profile_id: u.profileId,
      match_id: updated.id,
      elo_before: u.eloBefore,
      elo_after: u.eloAfter,
    }))
  );

  // Uppdatera räknare per spelare.
  for (const u of updates) {
    const isHome = home.some((p) => p.profileId === u.profileId);
    const wonField =
      result === "draw"
        ? "draws"
        : (result === "home" && isHome) || (result === "away" && !isHome)
        ? "wins"
        : "losses";

    const { data: current } = await admin
      .from("profiles")
      .select("matches_played, wins, draws, losses")
      .eq("id", u.profileId)
      .single();
    if (!current) continue;
    await admin
      .from("profiles")
      .update({
        elo: u.eloAfter,
        matches_played: current.matches_played + 1,
        wins: wonField === "wins" ? current.wins + 1 : current.wins,
        draws: wonField === "draws" ? current.draws + 1 : current.draws,
        losses: wonField === "losses" ? current.losses + 1 : current.losses,
      })
      .eq("id", u.profileId);
  }

  revalidatePath(`/matches/${parsed.data.matchId}`);
  revalidatePath("/matches");
  revalidatePath("/dashboard");
  return { ok: true };
}
