/**
 * ELO-implementation (Elo-rating system).
 *
 * Designval:
 * - Lagets rating = aritmetiskt snitt av deltagande spelares ELO.
 * - K-faktor varierar med matches_played: nya spelare rör sig snabbt (K=40),
 *   etablerade långsamt (K=20), erfarna mycket långsamt (K=15). Detta gör att
 *   nya spelare placeras snabbt i rätt division utan att destabilisera systemet.
 * - Vid oavgjort: score = 0.5 för båda.
 * - Vinst-deltat fördelas jämnt över alla spelare i laget (enklast, mest rättvist
 *   när vi inte har individuell prestation). När vi senare har MVP-röster eller
 *   målgörare kan vi vikta efter prestation.
 */

export const STARTING_ELO = 1200;

export type EloResult = "home" | "away" | "draw";

export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

export function kFactor(matchesPlayed: number): number {
  if (matchesPlayed < 10) return 40;
  if (matchesPlayed < 30) return 20;
  return 15;
}

export function resultToScore(result: EloResult, side: "home" | "away"): number {
  if (result === "draw") return 0.5;
  if (result === "home") return side === "home" ? 1 : 0;
  return side === "away" ? 1 : 0;
}

export function teamRating(playerElos: readonly number[]): number {
  if (playerElos.length === 0) return STARTING_ELO;
  const sum = playerElos.reduce((a, b) => a + b, 0);
  return sum / playerElos.length;
}

export interface PlayerForElo {
  profileId: string;
  elo: number;
  matchesPlayed: number;
}

export interface EloUpdate {
  profileId: string;
  eloBefore: number;
  eloAfter: number;
  delta: number;
}

/**
 * Räknar ut nya ELO-värden för båda lag givet ett resultat.
 * Returnerar en lista uppdateringar – callern persisterar.
 */
export function computeEloUpdates(
  home: readonly PlayerForElo[],
  away: readonly PlayerForElo[],
  result: EloResult
): EloUpdate[] {
  const homeRating = teamRating(home.map((p) => p.elo));
  const awayRating = teamRating(away.map((p) => p.elo));
  const expHome = expectedScore(homeRating, awayRating);
  const expAway = 1 - expHome;

  const updateSide = (
    players: readonly PlayerForElo[],
    expected: number,
    side: "home" | "away"
  ): EloUpdate[] => {
    const actual = resultToScore(result, side);
    return players.map((p) => {
      const k = kFactor(p.matchesPlayed);
      const delta = Math.round(k * (actual - expected));
      const eloAfter = Math.max(0, p.elo + delta);
      return {
        profileId: p.profileId,
        eloBefore: p.elo,
        eloAfter,
        delta: eloAfter - p.elo,
      };
    });
  };

  return [...updateSide(home, expHome, "home"), ...updateSide(away, expAway, "away")];
}
