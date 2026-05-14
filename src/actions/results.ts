"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reportResultSchema } from "@/lib/validation";
import { computeEloUpdates, type EloResult, type PlayerForElo } from "@/lib/elo";
import type { ActionState } from "./auth";

async function applyElo(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  matchId: string,
  homeTeamId: string,
  awayTeamId: string,
  homeScore: number,
  awayScore: number,
) {
  const { data: members } = await admin
    .from("team_members")
    .select("team_id, profile_id, profiles(elo, matches_played, wins, draws, losses)")
    .in("team_id", [homeTeamId, awayTeamId]);
  if (!members?.length) return;

  const home: PlayerForElo[] = [];
  const away: PlayerForElo[] = [];
  for (const m of members as unknown as Array<{
    team_id: string;
    profile_id: string;
    profiles: { elo: number; matches_played: number; wins: number; draws: number; losses: number } | null;
  }>) {
    const entry: PlayerForElo = {
      profileId:     m.profile_id,
      elo:           m.profiles?.elo ?? 1200,
      matchesPlayed: m.profiles?.matches_played ?? 0,
    };
    if (m.team_id === homeTeamId) home.push(entry);
    else away.push(entry);
  }

  const result: EloResult =
    homeScore > awayScore ? "home" : homeScore < awayScore ? "away" : "draw";

  const updates = computeEloUpdates(home, away, result);

  // Insert elo_history in one batch
  await admin.from("elo_history").insert(
    updates.map((u) => ({
      profile_id: u.profileId,
      match_id:   matchId,
      elo_before: u.eloBefore,
      elo_after:  u.eloAfter,
    }))
  );

  // Batch profile updates — build a map from the fetched members
  const memberMap = new Map<string, { matches_played: number; wins: number; draws: number; losses: number }>();
  for (const m of members as unknown as Array<{
    profile_id: string;
    profiles: { matches_played: number; wins: number; draws: number; losses: number } | null;
  }>) {
    memberMap.set(m.profile_id, {
      matches_played: m.profiles?.matches_played ?? 0,
      wins:           m.profiles?.wins           ?? 0,
      draws:          m.profiles?.draws          ?? 0,
      losses:         m.profiles?.losses         ?? 0,
    });
  }

  await Promise.all(
    updates.map((u) => {
      const isHome = home.some((p) => p.profileId === u.profileId);
      const wonField =
        result === "draw" ? "draws"
        : (result === "home" && isHome) || (result === "away" && !isHome) ? "wins"
        : "losses";
      const cur = memberMap.get(u.profileId);
      if (!cur) return Promise.resolve();
      return admin.from("profiles").update({
        elo:            u.eloAfter,
        matches_played: cur.matches_played + 1,
        wins:           wonField === "wins"   ? cur.wins   + 1 : cur.wins,
        draws:          wonField === "draws"  ? cur.draws  + 1 : cur.draws,
        losses:         wonField === "losses" ? cur.losses + 1 : cur.losses,
      }).eq("id", u.profileId);
    })
  );
}

export async function reportResultAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = reportResultSchema.safeParse({
    matchId:   formData.get("matchId"),
    homeScore: Number(formData.get("homeScore")),
    awayScore: Number(formData.get("awayScore")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltigt formulär" };

  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { error: uErr } = await userClient
    .from("matches")
    .update({
      home_score:  parsed.data.homeScore,
      away_score:  parsed.data.awayScore,
      status:      "awaiting_confirmation",
      reported_by: user.id,
    })
    .eq("id", parsed.data.matchId);

  if (uErr) return { error: uErr.message };
  revalidatePath(`/matches/${parsed.data.matchId}`);
  revalidatePath("/matches");
  return { ok: true };
}

export async function confirmResultAction(matchId: string): Promise<ActionState> {
  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("id, home_team_id, away_team_id, home_score, away_score, tier, reported_by, status")
    .eq("id", matchId)
    .single();
  if (!match) return { error: "Matchen hittades inte" };
  if (match.status !== "awaiting_confirmation") return { error: "Matchen väntar inte på bekräftelse" };

  // Null-guard on scores before ELO calculation
  if (match.home_score == null || match.away_score == null) {
    return { error: "Resultat saknas — kontakta admin" };
  }

  const { data: cap } = await admin
    .from("team_members")
    .select("team_id")
    .eq("profile_id", user.id)
    .eq("role", "captain")
    .in("team_id", [match.home_team_id, match.away_team_id]);
  if (!cap?.length) return { error: "Bara captain kan bekräfta" };

  await admin
    .from("matches")
    .update({ status: "played", played_at: new Date().toISOString(), confirmed_by: user.id })
    .eq("id", matchId);

  if (match.tier === "ranked") {
    await applyElo(admin, match.id, match.home_team_id, match.away_team_id, match.home_score, match.away_score);
  }

  revalidatePath(`/matches/${matchId}`);
  revalidatePath("/matches");
  revalidatePath("/dashboard");
  return { ok: true };
}
