import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, ArrowRight } from "lucide-react";
import { JoinQueueForm } from "./join-form";
import { InviteForm } from "./invite-form";
import { ADMIN_EMAIL } from "@/lib/env";
import { EmptyState } from "@/components/empty-state";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Matchkö",
  description: "Ställ dig i kö och matchas mot ett lag på din nivå.",
};

const AREA_LABELS: Record<string, string> = {
  nordost: "Nordost", centrum: "Centrum", sydvast: "Sydväst", hisingen: "Hisingen",
};

const DAY_LABELS: Record<string, string> = {
  monday: "Mån", tuesday: "Tis", wednesday: "Ons", thursday: "Tor", friday: "Fre",
  saturday: "Lör", sunday: "Sön", weekday: "Vardagar", weekend: "Helg",
};
const TIME_LABELS: Record<string, string> = {
  morning: "Förm", afternoon: "Efterm", evening: "Kväll",
};

function formatPrefs(days: string[], times: string[]): string {
  const d = (days ?? []).map((v) => DAY_LABELS[v] ?? v).join(", ");
  const t = (times ?? []).map((v) => TIME_LABELS[v] ?? v).join(", ");
  return [d, t].filter(Boolean).join(" · ") || "Inga preferenser";
}

export default async function QueuePage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const isAdmin = user.email === ADMIN_EMAIL;

  const [{ data: myTeams }, { data: myGroupQueues }, { data: queue }] = await Promise.all([
    supabase.from("team_members").select("role, teams(id, name, format)").eq("profile_id", user.id).eq("role", "captain"),
    supabase.from("match_queue").select("id, kind").eq("created_by", user.id).eq("kind", "group").eq("status", "waiting"),
    supabase
      .from("match_queue")
      .select("id, kind, tier, format, availability_days, time_of_day, preferred_city, group_size, status, created_at, teams(name), profiles:created_by(display_name)")
      .eq("status", "waiting")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <div className="space-y-6">
      {/* Sidhuvud */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-4 py-6 sm:px-6 sm:py-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent" />
        <div className="relative flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-medium text-amber-400 mb-1">Göteborg</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Matchkö</h1>
            <p className="mt-1 text-muted-foreground">Anmäl lag eller dig själv. Admin parar ihop när det stämmer.</p>
          </div>
          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:border-border transition-colors"
            >
              Admin-panel <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Formulär */}
        <Card className="border-border/60">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-base">Ställ dig i kö</CardTitle>
            <CardDescription>Du behöver vara captain för att anmäla ett lag.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <JoinQueueForm
              captainTeams={(myTeams ?? []).map((r: any) => ({
                id: r.teams.id,
                name: r.teams.name,
                format: r.teams.format,
              }))}
            />
            {(myGroupQueues ?? []).map((q: any) => (
              <InviteForm key={q.id} queueId={q.id} />
            ))}
          </CardContent>
        </Card>

        {/* Kö-lista */}
        <Card className="border-border/60">
          <CardHeader className="border-b border-border/50 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Väntar på match</CardTitle>
                <CardDescription>{queue?.length ?? 0} poster i kön</CardDescription>
              </div>
              {queue && queue.length > 0 && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {queue.length}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            {!queue?.length && (
              <EmptyState icon={Clock} title="Tom kö just nu" description="Var den första att ställa dig i kö!" />
            )}
            {queue?.map((q: any) => (
              <div key={q.id} className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 p-3 text-sm hover:bg-muted/40 transition-colors">
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {q.teams?.name ?? q.profiles?.display_name ?? "—"}
                    {q.kind === "group" && q.group_size ? (
                      <span className="text-muted-foreground font-normal"> ({q.group_size} spelare)</span>
                    ) : null}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {formatPrefs(q.availability_days, q.time_of_day)}
                    {q.preferred_city ? ` · ${AREA_LABELS[q.preferred_city] ?? q.preferred_city}` : ""}
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0 ml-3">
                  <Badge variant="outline" className="text-xs">{q.format}</Badge>
                  <Badge variant={q.tier === "ranked" ? "default" : "secondary"} className="text-xs">{q.tier === "ranked" ? "Tävling" : "För skoj"}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
