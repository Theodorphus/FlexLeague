import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { JoinLeaveTeam } from "./join-leave";

export default async function TeamPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("id, name, city, format, is_open, created_at")
    .eq("id", params.id)
    .single();
  if (!team) notFound();

  const { data: members } = await supabase
    .from("team_members")
    .select("role, joined_at, profiles(id, display_name, elo, position)")
    .eq("team_id", params.id);

  const isMember = members?.some((m: any) => m.profiles?.id === user?.id) ?? false;
  const teamElo = members?.length
    ? Math.round(members.reduce((s: number, m: any) => s + (m.profiles?.elo ?? 1200), 0) / members.length)
    : 1200;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{team.name}</h1>
          <p className="text-muted-foreground">{team.city ?? "—"} · {team.format}</p>
        </div>
        <div className="flex items-center gap-2">
          {team.is_open && <Badge variant="success">Öppen</Badge>}
          <JoinLeaveTeam teamId={team.id} isMember={isMember} isOpen={team.is_open} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardDescription>Lag-ELO</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{teamElo}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Medlemmar</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{members?.length ?? 0}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Format</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{team.format}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Medlemmar</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {members?.map((m: any) => (
            <div key={m.profiles?.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="font-medium">{m.profiles?.display_name}</div>
                <div className="text-xs text-muted-foreground">{m.profiles?.position} · ELO {m.profiles?.elo}</div>
              </div>
              <Badge variant={m.role === "captain" ? "default" : "secondary"}>{m.role}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
