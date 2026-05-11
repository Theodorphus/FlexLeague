import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: myTeams }, { data: upcoming }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("team_members")
      .select("role, teams(id, name, city, format)")
      .eq("profile_id", user.id),
    supabase
      .from("matches")
      .select("id, scheduled_at, status, format, tier, home_team_id, away_team_id, home:home_team_id(name), away:away_team_id(name)")
      .in("status", ["scheduled", "pending"])
      .order("scheduled_at", { ascending: true, nullsFirst: false })
      .limit(5),
  ]);

  const winRate = profile && profile.matches_played > 0
    ? Math.round((profile.wins / profile.matches_played) * 100)
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hej {profile?.display_name} 👋</h1>
        <p className="text-muted-foreground">Här är din översikt.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="ELO" value={profile?.elo ?? 1200} />
        <Stat label="Matcher" value={profile?.matches_played ?? 0} />
        <Stat label="Vinster" value={profile?.wins ?? 0} />
        <Stat label="Win rate" value={`${winRate}%`} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Mina lag</CardTitle>
            <CardDescription>Lag du är medlem i.</CardDescription>
          </div>
          <Link href="/teams"><Button variant="outline" size="sm">Alla lag</Button></Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {!myTeams?.length && <p className="text-sm text-muted-foreground">Du är inte med i något lag än.</p>}
          {myTeams?.map((row) => {
            const t = (row as any).teams;
            return (
              <Link key={t.id} href={`/teams/${t.id}`} className="flex items-center justify-between rounded-md border p-3 hover:bg-accent">
                <div>
                  <div className="font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.city ?? "—"} · {t.format}</div>
                </div>
                <Badge variant={row.role === "captain" ? "default" : "secondary"}>{row.role}</Badge>
              </Link>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kommande matcher</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {!upcoming?.length && <p className="text-sm text-muted-foreground">Inga inplanerade matcher.</p>}
          {upcoming?.map((m: any) => (
            <Link key={m.id} href={`/matches/${m.id}`} className="flex items-center justify-between rounded-md border p-3 hover:bg-accent">
              <div className="text-sm">
                <div className="font-medium">{m.home?.name} vs {m.away?.name}</div>
                <div className="text-xs text-muted-foreground">{formatDateTime(m.scheduled_at)}</div>
              </div>
              <Badge variant="outline">{m.tier} · {m.format}</Badge>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardDescription>{label}</CardDescription></CardHeader>
      <CardContent><div className="text-3xl font-bold">{value}</div></CardContent>
    </Card>
  );
}
