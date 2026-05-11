import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { JoinQueueForm } from "./join-form";
import { RunMatchmakingButton } from "./run-mm";

export default async function QueuePage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: myTeams } = await supabase
    .from("team_members")
    .select("role, teams(id, name, format)")
    .eq("profile_id", user.id)
    .eq("role", "captain");

  const { data: queue } = await supabase
    .from("match_queue")
    .select("id, kind, tier, format, available_from, available_to, preferred_city, status, created_at, teams(name), profiles:created_by(display_name)")
    .eq("status", "waiting")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Matchkö</h1>
          <p className="text-muted-foreground">Anmäl lag eller dig själv. Vi parar ihop när det går.</p>
        </div>
        <RunMatchmakingButton />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ställ er i kö</CardTitle>
            <CardDescription>Du behöver vara captain för att anmäla ett lag.</CardDescription>
          </CardHeader>
          <CardContent>
            <JoinQueueForm captainTeams={(myTeams ?? []).map((r: any) => ({ id: r.teams.id, name: r.teams.name, format: r.teams.format }))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Väntar på match</CardTitle>
            <CardDescription>{queue?.length ?? 0} poster i kön</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {!queue?.length && <p className="text-sm text-muted-foreground">Tom kö just nu.</p>}
            {queue?.map((q: any) => (
              <div key={q.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <div className="font-medium">{q.teams?.name ?? q.profiles?.display_name ?? "—"}</div>
                  <div className="text-xs text-muted-foreground">
                    {q.preferred_city ?? "Vilken stad som helst"} · {formatDateTime(q.available_from)} → {formatDateTime(q.available_to)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{q.format}</Badge>
                  <Badge variant={q.tier === "ranked" ? "default" : "secondary"}>{q.tier}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
