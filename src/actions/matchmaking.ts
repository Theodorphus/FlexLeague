"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findCasualPairs, findRankedPairs, type QueueCandidate } from "@/lib/matchmaking";
import { teamRating } from "@/lib/elo";
import type { ActionState } from "./auth";

export async function runMatchmakingAction(): Promise<ActionState & { created?: number }> {
  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  // 0) Rensa utgångna kö-poster
  await admin.rpc("expire_stale_queue_entries");

  // 1) Hämta alla 'waiting'-poster
  const { data: queueRows, error: qErr } = await admin
    .from("match_queue")
    .select("id, kind, team_id, created_by, format, tier, availability_days, time_of_day, preferred_city, created_at")
    .eq("status", "waiting");
  if (qErr) return { error: qErr.message };
  if (!queueRows || queueRows.length === 0) return { ok: true, created: 0 };

  // Bara lag-poster för nu
  const teamRows = queueRows.filter((r) => r.kind === "team" && r.team_id);
  if (teamRows.length < 2) return { ok: true, created: 0 };

  // 2) Hämta befintliga interest_matches för att undvika dubbletter
  const queueIds = teamRows.map((r) => r.id);
  const { data: existingInterests } = await admin
    .from("interest_matches")
    .select("queue_a_id, queue_b_id")
    .in("status", ["pending", "admin_reviewing", "slot_offered"])
    .or(`queue_a_id.in.(${queueIds.join(",")}),queue_b_id.in.(${queueIds.join(",")})`);

  const alreadyPaired = new Set<string>();
  for (const e of existingInterests ?? []) {
    alreadyPaired.add(e.queue_a_id);
    alreadyPaired.add(e.queue_b_id);
  }

  // 3) Bygg lagrating
  const teamIds = Array.from(new Set(teamRows.map((r) => r.team_id!)));
  const { data: members } = await admin
    .from("team_members")
    .select("team_id, profile_id, profiles(elo)")
    .in("team_id", teamIds);

  const ratingByTeam = new Map<string, number>();
  if (members) {
    const grouped = new Map<string, number[]>();
    for (const m of members as unknown as Array<{ team_id: string; profiles: { elo: number } | null }>) {
      const elo = m.profiles?.elo ?? 1200;
      const arr = grouped.get(m.team_id) ?? [];
      arr.push(elo);
      grouped.set(m.team_id, arr);
    }
    for (const [tid, elos] of grouped) ratingByTeam.set(tid, teamRating(elos));
  }

  // 4) Bygg kandidater (exkludera redan parade)
  const candidates: QueueCandidate[] = teamRows
    .filter((r) => !alreadyPaired.has(r.id))
    .map((r) => ({
      id:               r.id,
      teamId:           r.team_id,
      teamRating:       ratingByTeam.get(r.team_id!) ?? 1200,
      city:             r.preferred_city,
      availabilityDays: r.availability_days ?? [],
      timeOfDay:        r.time_of_day ?? [],
      createdAt:        new Date(r.created_at),
    }));

  // 5) Kör algoritm per tier
  const rankedCands = candidates.filter((c) => teamRows.find((r) => r.id === c.id)?.tier === "ranked");
  const casualCands = candidates.filter((c) => teamRows.find((r) => r.id === c.id)?.tier === "casual");
  const pairs = [...findRankedPairs(rankedCands), ...findCasualPairs(casualCands)];

  // 6) Skapa interest_matches (inte riktiga matcher)
  let created = 0;
  for (const pair of pairs) {
    const tierRow = teamRows.find((r) => r.id === pair.a.id);
    const { error } = await admin.from("interest_matches").insert({
      queue_a_id: pair.a.id,
      queue_b_id: pair.b.id,
      format:     tierRow?.format ?? "7v7",
      tier:       tierRow?.tier ?? "casual",
      elo_diff:   pair.eloDiff,
      status:     "pending",
    });
    if (!error) created++;
  }

  revalidatePath("/queue");
  revalidatePath("/admin");
  return { ok: true, created };
}

export async function confirmInterestMatchAction(
  interestId: string,
  homeTeamId: string,
  awayTeamId: string,
  format: string,
  tier: string,
  venueSlotId?: string,
): Promise<ActionState> {
  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  // Hämta lagens hemfärger för automatisk tilldelning
  const { data: teamColors } = await admin
    .from("teams")
    .select("id, primary_color")
    .in("id", [homeTeamId, awayTeamId]);

  const homeTeamColor = teamColors?.find((t) => t.id === homeTeamId)?.primary_color ?? "white";
  const awayTeamColor = teamColors?.find((t) => t.id === awayTeamId)?.primary_color ?? "black";

  // Konfliktdetektion: om samma färg → bortalaget får väst
  const resolvedHomeColor = homeTeamColor;
  const resolvedAwayColor = homeTeamColor === awayTeamColor ? "bib" : awayTeamColor;

  // Skapa riktig match
  const { data: match, error: mErr } = await admin
    .from("matches")
    .insert({
      home_team_id:  homeTeamId,
      away_team_id:  awayTeamId,
      format,
      tier,
      status:        venueSlotId ? "scheduled" : "pending",
      venue_slot_id: venueSlotId ?? null,
      home_color:    resolvedHomeColor,
      away_color:    resolvedAwayColor,
    })
    .select("id")
    .single();
  if (mErr || !match) return { error: mErr?.message ?? "Kunde inte skapa match" };

  // Om venue_slot: markera den som bokad
  if (venueSlotId) {
    await admin.from("venue_slots").update({ status: "booked", match_id: match.id }).eq("id", venueSlotId);
  }

  // Uppdatera interest_match
  await admin.from("interest_matches").update({ status: "confirmed" }).eq("id", interestId);

  // Hämta queue-ids och markera som matched
  const { data: interest } = await admin
    .from("interest_matches")
    .select("queue_a_id, queue_b_id")
    .eq("id", interestId)
    .single();
  if (interest) {
    await admin
      .from("match_queue")
      .update({ status: "matched", matched_into: match.id })
      .in("id", [interest.queue_a_id, interest.queue_b_id]);
  }

  revalidatePath("/admin");
  revalidatePath("/matches");
  revalidatePath("/queue");
  return { ok: true };
}

export async function rejectInterestMatchAction(interestId: string): Promise<ActionState> {
  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("interest_matches")
    .update({ status: "rejected" })
    .eq("id", interestId);

  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
