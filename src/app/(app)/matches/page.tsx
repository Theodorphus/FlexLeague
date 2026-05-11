import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function MatchesPage() {
  const supabase = createSupabaseServerClient();

  const { data: matches } = await supabase
    .from("matches")
    .select("id, status, format, tier, scheduled_at, played_at, home_score, away_score, home:home_team_id(id, name), away:away_team_id(id, name)")
    .order("scheduled_at", { ascending: false, nullsFirst: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Matcher</h1>
        <p className="text-muted-foreground">Inplanerade och spelade matcher.</p>
      </div>

      <div className="grid gap-3">
        {matches?.map((m: any) => (
          <Link key={m.id} href={`/matches/${m.id}`}>
            <Card className="transition-colors hover:bg-accent">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">
                    {m.home?.name} <span className="text-muted-foreground">vs</span> {m.away?.name}
                  </CardTitle>
                  <CardDescription>
                    {m.status === "played"
                      ? `Spelades ${formatDateTime(m.played_at)}`
                      : `Planerad ${formatDateTime(m.scheduled_at)}`}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {m.status === "played" && (
                    <span className="text-xl font-bold">{m.home_score} – {m.away_score}</span>
                  )}
                  <Badge variant={m.tier === "ranked" ? "default" : "secondary"}>{m.tier}</Badge>
                  <Badge variant="outline">{m.format}</Badge>
                </div>
              </CardHeader>
              <CardContent />
            </Card>
          </Link>
        ))}
        {!matches?.length && <p className="text-muted-foreground">Inga matcher än.</p>}
      </div>
    </div>
  );
}
