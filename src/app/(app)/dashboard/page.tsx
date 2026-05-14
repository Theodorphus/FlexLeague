import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { InviteResponder } from "./invite-responses";
import { EmptyState } from "@/components/empty-state";
import { Trophy, Users, ArrowRight, Calendar } from "lucide-react";

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: "Målvakt",
  defender:   "Försvarare",
  midfielder: "Mittfältare",
  forward:    "Forward",
  any:        "Valfri",
};

export const metadata = { title: "Dashboard — FlexLeague" };

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: myTeams }, { data: upcoming }, { data: pendingInvites }, { data: matchedQueues }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("team_members").select("role, teams(id, name, city, format)").eq("profile_id", user.id),
    supabase
      .from("matches")
      .select("id, scheduled_at, status, format, tier, home_team_id, away_team_id, home:home_team_id(name), away:away_team_id(name)")
      .in("status", ["scheduled", "pending", "awaiting_confirmation"])
      .order("scheduled_at", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from("team_invites")
      .select("id, status, queue_id, match_queue:queue_id(kind, profiles:created_by(display_name))")
      .eq("invitee_id", user.id).eq("status", "pending").gt("expires_at", new Date().toISOString()),
    supabase
      .from("match_queue")
      .select("id, matched_into, matches:matched_into(id, home:home_team_id(name), away:away_team_id(name), scheduled_at)")
      .eq("created_by", user.id).eq("status", "matched").not("matched_into", "is", null).limit(3),
  ]);

  const winRate = profile && profile.matches_played > 0
    ? Math.round((profile.wins / profile.matches_played) * 100) : 0;

  const STATS = [
    { label: "Poäng",    value: profile?.elo ?? 1200,          color: "text-primary" },
    { label: "Matcher",  value: profile?.matches_played ?? 0,  color: "text-foreground" },
    { label: "Vinster",  value: profile?.wins ?? 0,            color: "text-emerald-400" },
    { label: "Win rate", value: `${winRate}%`,                 color: "text-foreground" },
    { label: "Position", value: POSITION_LABELS[profile?.position ?? "any"] ?? "Valfri", color: "text-foreground" },
  ];

  return (
    <div className="space-y-8">
      {/* Sidhuvud */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-4 py-6 sm:px-6 sm:py-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent" />
        <div className="relative">
          <p className="text-sm font-medium text-primary mb-1">Välkommen tillbaka</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{profile?.display_name}</h1>
          <p className="mt-1 text-muted-foreground">Här är din översikt.</p>
        </div>
      </div>

      {/* Matchad-banner */}
      {matchedQueues && matchedQueues.length > 0 && (
        <div className="space-y-2">
          {matchedQueues.map((q: any) => {
            const m = q.matches;
            if (!m) return null;
            return (
              <Link key={q.id} href={`/matches/${m.id}`}>
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 text-sm hover:bg-emerald-500/15 transition-colors">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="font-semibold text-emerald-400">Kö-anmälan matchad!</span>
                  <span className="text-muted-foreground hidden sm:inline">
                    {m.home?.name} vs {m.away?.name}
                    {m.scheduled_at ? ` · ${new Date(m.scheduled_at).toLocaleDateString("sv-SE")}` : ""}
                  </span>
                  <span className="ml-auto flex items-center gap-1 text-muted-foreground">Visa <ArrowRight className="h-3.5 w-3.5" /></span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Inbjudningar */}
      {pendingInvites && pendingInvites.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="text-base">Inbjudningar ({pendingInvites.length})</CardTitle>
            <CardDescription>Du har blivit inbjuden till en grupp-kö.</CardDescription>
          </CardHeader>
          <CardContent>
            <InviteResponder
              invites={pendingInvites.map((inv: any) => ({
                id:          inv.id,
                inviterName: inv.match_queue?.profiles?.display_name ?? "Okänd",
                queueKind:   inv.match_queue?.kind ?? "group",
              }))}
            />
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid gap-2 grid-cols-2 sm:gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {STATS.map(({ label, value, color }) => (
          <div key={label} className="rounded-xl border border-border/60 bg-card px-4 py-5 text-center">
            <div className={`text-2xl font-extrabold tracking-tight ${color}`}>{value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>

      {/* Mina lag */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Mina lag</CardTitle>
          </div>
          <Link href="/teams"><Button variant="ghost" size="sm" className="text-xs">Alla lag <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {!myTeams?.length && (
            <EmptyState icon={Users} title="Du är inte med i något lag än" description="Gå med i ett öppet lag eller skapa ett eget." />
          )}
          {myTeams?.map((row) => {
            const t = (row as any).teams;
            if (!t) return null;
            return (
              <Link key={t.id} href={`/teams/${t.id}`} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 p-3 hover:bg-accent/50 transition-colors">
                <div>
                  <div className="font-medium text-sm">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.format}</div>
                </div>
                <Badge variant={row.role === "captain" ? "default" : "secondary"}>
                  {row.role === "captain" ? "Captain" : "Spelare"}
                </Badge>
              </Link>
            );
          })}
        </CardContent>
      </Card>

      {/* Kommande matcher */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Kommande matcher</CardTitle>
          </div>
          <Link href="/matches"><Button variant="ghost" size="sm" className="text-xs">Alla matcher <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {!upcoming?.length && (
            <EmptyState icon={Trophy} title="Inga inplanerade matcher" description="Ställ dig i kön för att matchas." />
          )}
          {upcoming?.map((m: any) => (
            <Link key={m.id} href={`/matches/${m.id}`} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 p-3 hover:bg-accent/50 transition-colors">
              <div>
                <div className="text-sm font-medium">{m.home?.name} vs {m.away?.name}</div>
                <div className="text-xs text-muted-foreground">{formatDateTime(m.scheduled_at)}</div>
              </div>
              <Badge variant={m.tier === "ranked" ? "default" : "secondary"} className="text-xs">{m.tier === "ranked" ? "Tävling" : "För skoj"}</Badge>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
