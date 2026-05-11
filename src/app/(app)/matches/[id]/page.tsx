import { notFound } from "next/navigation";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { ReportResultForm } from "./report-form";

export default async function MatchPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: match } = await supabase
    .from("matches")
    .select("*, home:home_team_id(id, name), away:away_team_id(id, name)")
    .eq("id", params.id)
    .single();
  if (!match) notFound();

  // Är användaren captain i något av lagen?
  let canReport = false;
  if (user) {
    const { data: cap } = await supabase
      .from("team_members")
      .select("team_id")
      .eq("profile_id", user.id)
      .eq("role", "captain")
      .in("team_id", [match.home_team_id, match.away_team_id]);
    canReport = !!cap?.length;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            <Link href={`/teams/${match.home.id}`} className="hover:underline">{match.home.name}</Link>
            {" vs "}
            <Link href={`/teams/${match.away.id}`} className="hover:underline">{match.away.name}</Link>
          </h1>
          <p className="text-muted-foreground">
            {match.status === "played"
              ? `Spelades ${formatDateTime(match.played_at)}`
              : `Planerad ${formatDateTime(match.scheduled_at)}`}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge variant={match.tier === "ranked" ? "default" : "secondary"}>{match.tier}</Badge>
          <Badge variant="outline">{match.format}</Badge>
          <Badge variant={match.status === "played" ? "success" : "warning"}>{match.status}</Badge>
        </div>
      </div>

      {match.status === "played" && (
        <Card>
          <CardHeader><CardTitle>Resultat</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-center gap-6 text-4xl font-bold">
              <span>{match.home_score}</span>
              <span className="text-muted-foreground">–</span>
              <span>{match.away_score}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {match.status !== "played" && canReport && (
        <Card>
          <CardHeader>
            <CardTitle>Rapportera resultat</CardTitle>
            <CardDescription>Endast captain kan rapportera.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportResultForm matchId={match.id} homeName={match.home.name} awayName={match.away.name} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
