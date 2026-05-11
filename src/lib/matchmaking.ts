/**
 * Matchmaking-algoritm.
 *
 * Indata: alla 'waiting'-poster i match_queue inom samma (format, tier).
 * Utdata: lista par (a, b) som ska matchas ihop.
 *
 * Strategi (enkel men robust):
 * 1. Filtrera kandidater per format + tier.
 * 2. För 'ranked' tier: sortera på lagrating, para grannar inom max ELO-diff.
 * 3. För 'casual': sortera på createdAt, para FIFO. Stad får matcha först.
 * 4. Krav på tidsöverlapp om båda har available_from/to satt.
 *
 * Skala: O(n log n). För n < 10 000 räcker detta. När vi växer kan vi
 * partitionera per stad och köra parallellt.
 */

export interface QueueCandidate {
  id: string;
  teamId: string | null;
  teamRating: number; // beräknad upstream
  city: string | null;
  availableFrom: Date | null;
  availableTo: Date | null;
  createdAt: Date;
}

export interface MatchPair {
  a: QueueCandidate;
  b: QueueCandidate;
  reason: string;
}

const RANKED_MAX_ELO_DIFF = 200;

function timeWindowsOverlap(a: QueueCandidate, b: QueueCandidate): boolean {
  // Om antingen sida saknar fönster → tolka som "öppen för allt".
  if (!a.availableFrom || !a.availableTo) return true;
  if (!b.availableFrom || !b.availableTo) return true;
  return a.availableFrom <= b.availableTo && b.availableFrom <= a.availableTo;
}

function citiesCompatible(a: QueueCandidate, b: QueueCandidate): boolean {
  if (!a.city || !b.city) return true;
  return a.city.toLowerCase() === b.city.toLowerCase();
}

export function findRankedPairs(candidates: QueueCandidate[]): MatchPair[] {
  const sorted = [...candidates].sort((x, y) => x.teamRating - y.teamRating);
  const taken = new Set<string>();
  const pairs: MatchPair[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    if (!a || taken.has(a.id)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (!b || taken.has(b.id)) continue;
      if (b.teamRating - a.teamRating > RANKED_MAX_ELO_DIFF) break;
      if (a.teamId && b.teamId && a.teamId === b.teamId) continue;
      if (!citiesCompatible(a, b)) continue;
      if (!timeWindowsOverlap(a, b)) continue;
      taken.add(a.id);
      taken.add(b.id);
      pairs.push({
        a,
        b,
        reason: `ranked: Δelo=${Math.round(b.teamRating - a.teamRating)}`,
      });
      break;
    }
  }
  return pairs;
}

export function findCasualPairs(candidates: QueueCandidate[]): MatchPair[] {
  const sorted = [...candidates].sort(
    (x, y) => x.createdAt.getTime() - y.createdAt.getTime()
  );
  const taken = new Set<string>();
  const pairs: MatchPair[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    if (!a || taken.has(a.id)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (!b || taken.has(b.id)) continue;
      if (a.teamId && b.teamId && a.teamId === b.teamId) continue;
      if (!citiesCompatible(a, b)) continue;
      if (!timeWindowsOverlap(a, b)) continue;
      taken.add(a.id);
      taken.add(b.id);
      pairs.push({ a, b, reason: "casual: FIFO" });
      break;
    }
  }
  return pairs;
}
