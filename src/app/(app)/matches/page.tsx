import type { Metadata } from "next";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Matcher",
  description: "Inplanerade och spelade matcher på FlexLeague.",
};

const STATUS_META: Record<string, { label: string; dot: string; badge: string }> = {
  pending:               { label: "Väntar",      dot: "bg-zinc-400",   badge: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30" },
  scheduled:             { label: "Inplanerad",  dot: "bg-blue-400",   badge: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
  awaiting_confirmation: { label: "Bekräftas",   dot: "bg-amber-400",  badge: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
  played:                { label: "Spelad",       dot: "bg-emerald-400",badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  cancelled:             { label: "Inställd",     dot: "bg-red-400",    badge: "bg-red-500/10 text-red-400 border-red-500/30" },
  disputed:              { label: "Tvist",        dot: "bg-purple-400", badge: "bg-purple-500/10 text-purple-400 border-purple-500/30" },
};

const COLOR_DOT: Record<string, string> = {
  white: "bg-white border border-zinc-400", black: "bg-zinc-900", red: "bg-red-500",
  blue: "bg-blue-500", yellow: "bg-yellow-400", green: "bg-green-500",
  orange: "bg-orange-500", purple: "bg-purple-500", bib: "bg-amber-400",
};

export default async function MatchesPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: matches }, { data: myMemberships }] = await Promise.all([
    supabase
      .from("matches")
      .select("id, status, format, tier, scheduled_at, played_at, home_score, away_score, home_color, away_color, home:home_team_id(id, name), away:away_team_id(id, name)")
      .order("created_at", { ascending: false })
      .limit(60),
    user
      ? supabase.from("team_members").select("team_id").eq("profile_id", user.id)
      : Promise.resolve({ data: [] }),
  ]);

  const myTeamIds = new Set((myMemberships ?? []).map((m: any) => m.team_id));

  const played  = matches?.filter((m) => m.status === "played") ?? [];
  const active  = matches?.filter((m) => m.status !== "played") ?? [];

  return (
    <div className="space-y-6">
      {/* Sidhuvud */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-4 py-6 sm:px-6 sm:py-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent" />
        <div className="relative">
          <p className="text-sm font-medium text-purple-400 mb-1">Historik</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Matcher</h1>
          <p className="mt-1 text-muted-foreground">Inplanerade och spelade matcher.</p>
        </div>
      </div>

      {/* Aktiva matcher */}
      {active.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">Aktiva</h2>
          {active.map((m: any) => <MatchRow key={m.id} m={m} myTeamIds={myTeamIds} />)}
        </section>
      )}

      {/* Spelade matcher */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
          {played.length > 0 ? "Spelade" : ""}
        </h2>
        {played.map((m: any) => <MatchRow key={m.id} m={m} myTeamIds={myTeamIds} />)}
        {!matches?.length && (
          <EmptyState icon={Trophy} title="Inga matcher än" description="När matcher skapas dyker de upp här." />
        )}
      </section>
    </div>
  );
}

function MatchRow({ m, myTeamIds }: { m: any; myTeamIds: Set<string> }) {
  const isMyMatch = myTeamIds.has(m.home?.id) || myTeamIds.has(m.away?.id);
  const DEFAULT_STATUS = { label: "Väntar", dot: "bg-zinc-400", badge: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30" };
  const status = STATUS_META[m.status] ?? DEFAULT_STATUS;
  const played    = m.status === "played";

  return (
    <Link href={`/matches/${m.id}`}>
      <div className={`group flex items-center gap-4 rounded-xl border bg-card px-4 py-3.5 transition-all hover:bg-accent/40 card-hover ${isMyMatch ? "border-primary/40" : "border-border/60"}`}>
        {/* Status-prick */}
        <span className={`h-2 w-2 rounded-full shrink-0 ${status.dot}`} />

        {/* Lagnamn + färger */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 font-medium text-sm flex-wrap">
            {m.home_color && <span className={`h-3 w-3 rounded-full shrink-0 ${COLOR_DOT[m.home_color] ?? ""}`} />}
            <span className="truncate">{m.home?.name}</span>
            <span className="text-muted-foreground font-normal text-xs">vs</span>
            {m.away_color && <span className={`h-3 w-3 rounded-full shrink-0 ${COLOR_DOT[m.away_color] ?? ""}`} />}
            <span className="truncate">{m.away?.name}</span>
            {isMyMatch && <span className="text-xs text-primary font-normal">(ditt lag)</span>}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {played ? `Spelades ${formatDateTime(m.played_at)}` : m.scheduled_at ? formatDateTime(m.scheduled_at) : status.label}
          </div>
        </div>

        {/* Resultat + badges */}
        <div className="flex items-center gap-2 shrink-0">
          {played && (
            <span className="text-base font-bold tabular-nums">{m.home_score} – {m.away_score}</span>
          )}
          <span className={`hidden sm:inline rounded-full border px-2 py-0.5 text-xs ${status.badge}`}>
            {status.label}
          </span>
          <Badge variant={m.tier === "ranked" ? "default" : "secondary"} className="text-xs">{m.tier === "ranked" ? "Tävling" : "För skoj"}</Badge>
        </div>
      </div>
    </Link>
  );
}
