import { notFound } from "next/navigation";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { Metadata } from "next";
import { JoinLeaveTeam } from "./join-leave";
import { TeamColorPicker } from "./team-color-picker";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.from("teams").select("name, city").eq("id", params.id).single();
  if (!data) return { title: "Lag" };
  return {
    title: data.name,
    description: `${data.name}${data.city ? ` från ${data.city}` : ""} på FlexLeague.`,
  };
}

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: "Målvakt",
  defender:   "Försvarare",
  midfielder: "Mittfältare",
  forward:    "Forward",
  any:        "Valfri",
};

export default async function TeamPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("id, name, city, format, is_open, primary_color, created_at")
    .eq("id", params.id)
    .single();
  if (!team) notFound();

  const [{ data: members }, { data: matchHistory }] = await Promise.all([
    supabase
      .from("team_members")
      .select("role, joined_at, profiles(id, display_name, elo, position)")
      .eq("team_id", params.id),
    supabase
      .from("matches")
      .select("id, status, format, tier, scheduled_at, played_at, home_score, away_score, home_team_id, away_team_id, home:home_team_id(name), away:away_team_id(name)")
      .or(`home_team_id.eq.${params.id},away_team_id.eq.${params.id}`)
      .eq("status", "played")
      .order("played_at", { ascending: false })
      .limit(20),
  ]);

  const isMember  = members?.some((m: any) => m.profiles?.id === user?.id) ?? false;
  const isCaptain = members?.some((m: any) => m.profiles?.id === user?.id && m.role === "captain") ?? false;
  const teamElo  = members?.length
    ? Math.round(members.reduce((s: number, m: any) => s + (m.profiles?.elo ?? 1200), 0) / members.length)
    : 1200;

  // Beräkna W/D/L från matchhistoriken
  let wins = 0, draws = 0, losses = 0;
  for (const m of matchHistory ?? []) {
    const isHome = (m as any).home_team_id === params.id;
    const gs = isHome ? (m as any).home_score : (m as any).away_score;
    const ga = isHome ? (m as any).away_score : (m as any).home_score;
    if (gs > ga) wins++;
    else if (gs === ga) draws++;
    else losses++;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl truncate">{team.name}</h1>
          <p className="text-muted-foreground text-sm">{team.city ?? "—"} · {team.format}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {team.is_open && <Badge variant="success" className="hidden sm:inline-flex">Öppen</Badge>}
          <JoinLeaveTeam teamId={team.id} isMember={isMember} isOpen={team.is_open} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardDescription>Lag-ELO</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold">{teamElo}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Matcher</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold">{matchHistory?.length ?? 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Medlemmar</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold">{members?.length ?? 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>W / D / L</CardDescription></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              <span className="text-emerald-400">{wins}</span>
              <span className="text-muted-foreground"> / </span>
              <span className="text-yellow-400">{draws}</span>
              <span className="text-muted-foreground"> / </span>
              <span className="text-red-400">{losses}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lagfärg — bara captain */}
      {isCaptain && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Laginställningar</CardTitle>
            <CardDescription>Hemfärgen används automatiskt vid matchskapande.</CardDescription>
          </CardHeader>
          <CardContent>
            <TeamColorPicker teamId={team.id} currentColor={team.primary_color ?? "white"} />
          </CardContent>
        </Card>
      )}

      {/* Spelare */}
      <Card>
        <CardHeader><CardTitle>Spelare</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {members?.map((m: any) => (
            <div key={m.profiles?.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="font-medium">{m.profiles?.display_name}</div>
                <div className="text-xs text-muted-foreground">
                  {POSITION_LABELS[m.profiles?.position] ?? m.profiles?.position} · ELO {m.profiles?.elo}
                </div>
              </div>
              <Badge variant={m.role === "captain" ? "default" : "secondary"}>
                {m.role === "captain" ? "Captain" : "Spelare"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Matchhistorik */}
      <Card>
        <CardHeader>
          <CardTitle>Matchhistorik</CardTitle>
          <CardDescription>Senaste {matchHistory?.length ?? 0} spelade matcher</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {!matchHistory?.length && (
            <p className="text-sm text-muted-foreground">Inga spelade matcher än.</p>
          )}
          {matchHistory?.map((m: any) => {
            const isHome  = m.home_team_id === params.id;
            const gs      = isHome ? m.home_score : m.away_score;
            const ga      = isHome ? m.away_score : m.home_score;
            const outcome = gs > ga ? "win" : gs === ga ? "draw" : "loss";
            const opponent = isHome ? m.away?.name : m.home?.name;
            const opponentId = isHome ? m.away_team_id : m.home_team_id;
            return (
              <Link key={m.id} href={`/matches/${m.id}`} className="flex items-center justify-between rounded-md border p-3 hover:bg-accent">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${outcome === "win" ? "bg-emerald-400" : outcome === "draw" ? "bg-yellow-400" : "bg-red-400"}`} />
                  <div>
                    <div className="text-sm font-medium">
                      vs <Link href={`/teams/${opponentId}`} className="hover:underline" onClick={(e) => e.stopPropagation()}>{opponent}</Link>
                    </div>
                    <div className="text-xs text-muted-foreground">{formatDateTime(m.played_at)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-base font-bold ${outcome === "win" ? "text-emerald-400" : outcome === "draw" ? "text-yellow-400" : "text-red-400"}`}>
                    {gs} – {ga}
                  </span>
                  <Badge variant={m.tier === "ranked" ? "default" : "secondary"}>{m.tier}</Badge>
                </div>
              </Link>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
