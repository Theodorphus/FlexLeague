/**
 * Matchmaking-algoritm.
 *
 * Indata: alla 'waiting'-poster i match_queue inom samma (format, tier).
 * Utdata: lista par (a, b) som skapas som interest_matches för admin-granskning.
 *
 * Strategi:
 * 1. För 'ranked': sortera på lagrating, para grannar inom max ELO-diff.
 * 2. För 'casual': FIFO. Stad matchas i första hand.
 * 3. Dag/tid-preferenser jämförs om satta (minst ett gemensamt värde).
 */

export interface QueueCandidate {
  id: string;
  teamId: string | null;
  teamRating: number;
  city: string | null;
  availabilityDays: string[];
  timeOfDay: string[];
  createdAt: Date;
}

export interface MatchPair {
  a: QueueCandidate;
  b: QueueCandidate;
  eloDiff: number;
  reason: string;
}

const RANKED_MAX_ELO_DIFF = 200;

function hasOverlap(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return true;
  return a.some((v) => b.includes(v));
}

function citiesCompatible(a: QueueCandidate, b: QueueCandidate): boolean {
  if (!a.city || !b.city) return true;
  return a.city.toLowerCase() === b.city.toLowerCase();
}

function preferencesCompatible(a: QueueCandidate, b: QueueCandidate): boolean {
  return hasOverlap(a.availabilityDays, b.availabilityDays) &&
         hasOverlap(a.timeOfDay, b.timeOfDay);
}

export function findRankedPairs(candidates: QueueCandidate[]): MatchPair[] {
  const sorted = [...candidates].sort((x, y) => x.teamRating - y.teamRating);
  const taken  = new Set<string>();
  const pairs: MatchPair[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    if (!a || taken.has(a.id)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (!b || taken.has(b.id)) continue;
      const diff = b.teamRating - a.teamRating;
      if (diff > RANKED_MAX_ELO_DIFF) break;
      if (a.teamId && b.teamId && a.teamId === b.teamId) continue;
      if (!citiesCompatible(a, b)) continue;
      if (!preferencesCompatible(a, b)) continue;
      taken.add(a.id);
      taken.add(b.id);
      pairs.push({ a, b, eloDiff: Math.round(diff), reason: `ranked: Δelo=${Math.round(diff)}` });
      break;
    }
  }
  return pairs;
}

export function findCasualPairs(candidates: QueueCandidate[]): MatchPair[] {
  const sorted = [...candidates].sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime());
  const taken  = new Set<string>();
  const pairs: MatchPair[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    if (!a || taken.has(a.id)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (!b || taken.has(b.id)) continue;
      if (a.teamId && b.teamId && a.teamId === b.teamId) continue;
      if (!citiesCompatible(a, b)) continue;
      if (!preferencesCompatible(a, b)) continue;
      taken.add(a.id);
      taken.add(b.id);
      const diff = Math.round(Math.abs(a.teamRating - b.teamRating));
      pairs.push({ a, b, eloDiff: diff, reason: "casual: FIFO" });
      break;
    }
  }
  return pairs;
}
