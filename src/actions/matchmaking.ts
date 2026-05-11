"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  findCasualPairs,
  findRankedPairs,
  type QueueCandidate,
} from "@/lib/matchmaking";
import { teamRating } from "@/lib/elo";
import type { ActionState } from "./auth";

/**
 * Triggas manuellt från UI:t (eller från en cron i framtiden).
 * Hittar par av "waiting"-poster, skapar matcher, sätter status='matched'.
 * Returnerar antal skapade matcher.
 */
export async function runMatchmakingAction(): Promise<ActionState & { created?: number }> {
  // Endast inloggade får trigga (även om service-role gör jobbet).
  const userClient = createSupabaseServerClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const admin = createSupabaseAdminClient();

  // 1) Hämta alla 'waiting' poster + relevanta lag-spelare för rating.
  const { data: queueRows, error: qErr } = await admin
    .from("match_queue")
    .select("id, kind, team_id, created_by, format, tier, available_from, available_to, preferred_city, created_at")
    .eq("status", "waiting");
  if (qErr) return { error: qErr.message };
  if (!queueRows || queueRows.length === 0) return { ok: true, created: 0 };

  // 2) Bygg upp lag-rating per queue-rad.
  //    Solo/group-poster har inget team än → skapa ett ad-hoc-lag senare.
  //    För enkelhet i MVP: matcha bara kind='team' tills vidare; solo/group
  //    placeras in i en separat algoritm-iteration när vi har gruppering.
  const teamRows = queueRows.filter((r) => r.kind === "team" && r.team_id);
  if (teamRows.length < 2) return { ok: true, created: 0 };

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

  // 3) Bygg kandidat-objekt.
  const candidates: QueueCandidate[] = teamRows.map((r) => ({
    id: r.id,
    teamId: r.team_id,
    teamRating: ratingByTeam.get(r.team_id!) ?? 1200,
    city: r.preferred_city,
    availableFrom: r.available_from ? new Date(r.available_from) : null,
    availableTo: r.available_to ? new Date(r.available_to) : null,
    createdAt: new Date(r.created_at),
  }));

  // 4) Kör matchmaking per tier.
  const rankedCands = candidates.filter((c) =>
    teamRows.find((r) => r.id === c.id)?.tier === "ranked"
  );
  const casualCands = candidates.filter((c) =>
    teamRows.find((r) => r.id === c.id)?.tier === "casual"
  );
  const pairs = [...findRankedPairs(rankedCands), ...findCasualPairs(casualCands)];

  let created = 0;
  for (const pair of pairs) {
    const a = teamRows.find((r) => r.id === pair.a.id)!;
    const b = teamRows.find((r) => r.id === pair.b.id)!;

    // Pick a scheduled_at: midpoint av överlappande fönster, eller null.
    let scheduledAt: string | null = null;
    if (a.available_from && a.available_to && b.available_from && b.available_to) {
      const start = new Date(Math.max(new Date(a.available_from).getTime(), new Date(b.available_from).getTime()));
      const end   = new Date(Math.min(new Date(a.available_to).getTime(),   new Date(b.available_to).getTime()));
      scheduledAt = new Date((start.getTime() + end.getTime()) / 2).toISOString();
    }

    const { data: match, error: mErr } = await admin
      .from("matches")
      .insert({
        home_team_id: a.team_id,
        away_team_id: b.team_id,
        format: a.format,
        tier: a.tier,
        status: scheduledAt ? "scheduled" : "pending",
        scheduled_at: scheduledAt,
      })
      .select("id")
      .single();
    if (mErr || !match) continue;

    await admin
      .from("match_queue")
      .update({ status: "matched", matched_into: match.id })
      .in("id", [a.id, b.id]);

    created++;
  }

  revalidatePath("/queue");
  revalidatePath("/matches");
  return { ok: true, created };
}
