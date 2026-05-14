import type { Metadata } from "next";
import { Users } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Spelare",
  description: "ELO-leaderboard över alla spelare på FlexLeague.",
};

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: "Målvakt",
  defender:   "Försvarare",
  midfielder: "Mittfältare",
  forward:    "Forward",
  any:        "Valfri",
};

const POSITION_COLORS: Record<string, string> = {
  goalkeeper: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  defender:   "bg-blue-500/15 text-blue-400 border-blue-500/30",
  midfielder: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  forward:    "bg-red-500/15 text-red-400 border-red-500/30",
  any:        "bg-muted text-muted-foreground border-border",
};

const RANK_STYLE = ["text-yellow-400", "text-zinc-300", "text-amber-600"];

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: { position?: string; city?: string };
}) {
  const supabase = createSupabaseServerClient();

  let query = supabase
    .from("profiles")
    .select("id, username, display_name, city, position, elo, matches_played, wins, losses")
    .order("elo", { ascending: false })
    .limit(100);

  if (searchParams.position && searchParams.position !== "all") {
    query = query.eq("position", searchParams.position);
  }
  if (searchParams.city) {
    query = query.ilike("city", `%${searchParams.city}%`);
  }

  const { data: players } = await query;
  const positions = ["all", "goalkeeper", "defender", "midfielder", "forward", "any"];

  return (
    <div className="space-y-6">
      {/* Sidhuvud */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent" />
        <div className="relative flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-medium text-blue-400 mb-1">Leaderboard</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Spelare</h1>
            <p className="mt-1 text-muted-foreground">{players?.length ?? 0} spelare rankade efter ELO</p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="space-y-3">
        <form method="get" className="flex gap-2 max-w-sm">
          <input
            type="text"
            name="city"
            defaultValue={searchParams.city ?? ""}
            placeholder="Filtrera på stad…"
            className="flex h-9 flex-1 rounded-lg border border-border/60 bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button type="submit" className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
            Sök
          </button>
          {searchParams.city && (
            <a href="/players" className="flex items-center rounded-lg border border-border/60 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors">✕</a>
          )}
        </form>

        <div className="flex flex-wrap gap-2">
          {positions.map((pos) => {
            const active = (searchParams.position ?? "all") === pos;
            const label  = pos === "all" ? "Alla" : (POSITION_LABELS[pos] ?? pos);
            const href = pos === "all"
              ? (searchParams.city ? `/players?city=${searchParams.city}` : "/players")
              : (searchParams.city ? `/players?position=${pos}&city=${searchParams.city}` : `/players?position=${pos}`);
            return (
              <a
                key={pos}
                href={href}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {label}
              </a>
            );
          })}
        </div>
      </div>

      {/* Ranking */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/50 pb-4">
          <CardTitle className="text-base">Ranking</CardTitle>
          <CardDescription>Sorterat efter ELO-rating</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {players?.map((p, i) => {
              const winRate = p.matches_played > 0
                ? Math.round((p.wins / p.matches_played) * 100) : 0;
              const isTop3 = i < 3;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/40 ${isTop3 ? "bg-muted/20" : ""}`}
                >
                  <span className={`w-7 shrink-0 text-center text-sm font-bold tabular-nums ${RANK_STYLE[i] ?? "text-muted-foreground"}`}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold truncate">{p.display_name}</span>
                      <span className="text-xs text-muted-foreground hidden sm:inline">@{p.username}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.city ?? "—"} · {p.matches_played} matcher · {winRate}% win rate
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`hidden sm:inline rounded-full border px-2 py-0.5 text-xs ${POSITION_COLORS[p.position] ?? POSITION_COLORS.any}`}>
                      {POSITION_LABELS[p.position] ?? p.position}
                    </span>
                    <span className={`text-lg font-extrabold tabular-nums w-16 text-right ${isTop3 ? "text-primary" : "text-foreground"}`}>
                      {p.elo}
                    </span>
                  </div>
                </div>
              );
            })}
            {!players?.length && (
              <div className="px-6">
                <EmptyState icon={Users} title="Inga spelare hittades" description="Prova ett annat filter." />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
