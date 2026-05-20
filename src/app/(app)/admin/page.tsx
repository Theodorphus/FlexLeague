import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { VenueSlotForm } from "./venue-slot-form";
import { InterestActions } from "./interest-actions";
import { MatchColorPicker } from "./match-color-picker";
import { RunMatchmakingButton } from "../queue/run-mm";
import { MatchProposalForm } from "./match-proposal-form";
import { AddTicketsForm } from "./add-tickets-form";
import { ProposalCancelButton } from "./proposal-cancel-button";
import { ADMIN_EMAIL } from "@/lib/env";

const DAY_LABELS: Record<string, string> = {
  monday: "Mån", tuesday: "Tis", wednesday: "Ons", thursday: "Tor", friday: "Fre",
  saturday: "Lör", sunday: "Sön", weekday: "Vardagar", weekend: "Helg",
};
const TIME_LABELS: Record<string, string> = {
  morning: "Förmiddag", afternoon: "Eftermiddag", evening: "Kväll",
};

function formatPrefs(days: string[], times: string[]): string {
  const d = days.map((v) => DAY_LABELS[v] ?? v).join(", ");
  const t = times.map((v) => TIME_LABELS[v] ?? v).join(", ");
  if (!d && !t) return "Inga preferenser";
  return [d, t].filter(Boolean).join(" · ");
}

export default async function AdminPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email !== ADMIN_EMAIL) redirect("/dashboard");

  const admin = createSupabaseAdminClient();

  const [{ data: interests }, { data: slots }, { data: activeMatches }, { data: proposals }, { data: allPlayers }] = await Promise.all([
    admin
      .from("interest_matches")
      .select(`
        id, status, format, tier, elo_diff, created_at,
        queue_a:queue_a_id(id, team_id, availability_days, time_of_day, preferred_city, teams:team_id(id, name)),
        queue_b:queue_b_id(id, team_id, availability_days, time_of_day, preferred_city, teams:team_id(id, name))
      `)
      .in("status", ["pending", "admin_reviewing"])
      .order("created_at", { ascending: false }),
    admin
      .from("venue_slots")
      .select("id, venue_name, venue_address, scheduled_at, format, tier, city, notes, status")
      .eq("status", "open")
      .order("scheduled_at", { ascending: true }),
    admin
      .from("matches")
      .select("id, status, format, tier, scheduled_at, home_color, away_color, bib_request, home:home_team_id(id, name), away:away_team_id(id, name)")
      .in("status", ["pending", "scheduled"])
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("match_proposals")
      .select("id, title, venue, scheduled_at, slots_total, slots_filled, status, price_per_slot")
      .in("status", ["open", "confirmed"])
      .order("scheduled_at", { ascending: true }),
    admin
      .from("profiles")
      .select("id, username, display_name, ticket_balance")
      .order("display_name", { ascending: true }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
          <p className="text-muted-foreground">Hantera matchförslag och plantider.</p>
        </div>
        <RunMatchmakingButton />
      </div>

      {/* Matchförslag (biljettbaserat) */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Matchförslag – biljetter ({proposals?.length ?? 0})</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Skapa matchförslag</CardTitle>
              <CardDescription>Spelare tackar ja med sina biljetter.</CardDescription>
            </CardHeader>
            <CardContent>
              <MatchProposalForm />
            </CardContent>
          </Card>

          <div className="space-y-3">
            {!proposals?.length && (
              <p className="text-sm text-muted-foreground">Inga öppna matchförslag.</p>
            )}
            {proposals?.map((p: any) => (
              <Card key={p.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-base">{p.title}</CardTitle>
                    <CardDescription>
                      {formatDateTime(p.scheduled_at)}{p.venue ? ` · ${p.venue}` : ""}
                    </CardDescription>
                    <p className="text-sm font-medium">
                      {p.slots_filled}/{p.slots_total} platser · {p.price_per_slot} kr/st
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Badge variant={p.status === "confirmed" ? "default" : "secondary"}>{p.status}</Badge>
                    {p.status === "open" && (
                      <ProposalCancelButton proposalId={p.id} />
                    )}
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Manuell biljetthantering */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Lägg till biljetter manuellt (Swish)</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Påfyllning</CardTitle>
              <CardDescription>Använd detta när en spelare swishat dig.</CardDescription>
            </CardHeader>
            <CardContent>
              <AddTicketsForm players={(allPlayers ?? []) as any} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Swish-instruktion</CardTitle>
              <CardDescription>Skicka detta till spelare som vill betala via Swish.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>Swish-nummer: <span className="font-mono font-semibold">070-XXX XX XX</span></p>
              <p>Meddelande: <span className="font-mono">ditt användarnamn + antal biljetter</span></p>
              <p className="text-xs text-muted-foreground">T.ex: &quot;johndoe 3&quot; för 3 biljetter (90 kr)</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Intresse-matchningar */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Matchförslag ({interests?.length ?? 0})</h2>
        {!interests?.length && (
          <p className="text-sm text-muted-foreground">Inga förslag just nu. Kör matchmaking för att generera.</p>
        )}
        <div className="grid gap-3">
          {interests?.map((im: any) => {
            const teamA = im.queue_a?.teams;
            const teamB = im.queue_b?.teams;
            return (
              <Card key={im.id}>
                <CardHeader className="flex-row items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-base">
                      {teamA?.name ?? "?"} <span className="text-muted-foreground">vs</span> {teamB?.name ?? "?"}
                    </CardTitle>
                    <CardDescription>
                      Δelo {im.elo_diff ?? "?"} · {formatDateTime(im.created_at)}
                    </CardDescription>
                    <div className="text-xs text-muted-foreground space-y-0.5 pt-1">
                      <div>{teamA?.name}: {formatPrefs(im.queue_a?.availability_days ?? [], im.queue_a?.time_of_day ?? [])} {im.queue_a?.preferred_city ? `· ${im.queue_a.preferred_city}` : ""}</div>
                      <div>{teamB?.name}: {formatPrefs(im.queue_b?.availability_days ?? [], im.queue_b?.time_of_day ?? [])} {im.queue_b?.preferred_city ? `· ${im.queue_b.preferred_city}` : ""}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex gap-2">
                      <Badge variant={im.tier === "ranked" ? "default" : "secondary"}>{im.tier}</Badge>
                      <Badge variant="outline">{im.format}</Badge>
                    </div>
                    <InterestActions
                      interestId={im.id}
                      homeTeamId={teamA?.id ?? ""}
                      awayTeamId={teamB?.id ?? ""}
                      format={im.format}
                      tier={im.tier}
                    />
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Lagfärger per match */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Lagfärger ({activeMatches?.length ?? 0} aktiva matcher)</h2>
        {!activeMatches?.length && (
          <p className="text-sm text-muted-foreground">Inga aktiva matcher att sätta färger på.</p>
        )}
        <div className="grid gap-3">
          {activeMatches?.map((m: any) => (
            <Card key={m.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  {m.home?.name} vs {m.away?.name}
                </CardTitle>
                <CardDescription>
                  {formatDateTime(m.scheduled_at) || "Tid ej fastställd"} · {m.format} · {m.tier}
                </CardDescription>
                {m.bib_request && (
                  <p className="text-xs text-amber-400 mb-2">
                    ⚠ Västar begärda av {m.bib_request === "both" ? "båda lagen" : m.bib_request === "home" ? m.home?.name : m.away?.name}
                  </p>
                )}
                <MatchColorPicker
                  matchId={m.id}
                  homeName={m.home?.name}
                  awayName={m.away?.name}
                  initialHome={m.home_color ?? "white"}
                  initialAway={m.away_color ?? "black"}
                />
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Venue slots */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Lediga plantider ({slots?.length ?? 0})</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Lägg ut en tid</CardTitle>
              <CardDescription>Lag kan sedan ansöka om att spela denna tid.</CardDescription>
            </CardHeader>
            <CardContent>
              <VenueSlotForm />
            </CardContent>
          </Card>

          <div className="space-y-3">
            {!slots?.length && (
              <p className="text-sm text-muted-foreground">Inga öppna tider utlagda.</p>
            )}
            {slots?.map((s: any) => (
              <Card key={s.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{s.venue_name}</CardTitle>
                    <CardDescription>
                      {formatDateTime(s.scheduled_at)}{s.city ? ` · ${s.city}` : ""}
                    </CardDescription>
                    {s.venue_address && (
                      <p className="text-xs text-muted-foreground mt-1">{s.venue_address}</p>
                    )}
                    {s.notes && (
                      <p className="text-xs text-muted-foreground mt-1 italic">{s.notes}</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {s.tier && <Badge variant={s.tier === "ranked" ? "default" : "secondary"}>{s.tier}</Badge>}
                    <Badge variant="outline">{s.format}</Badge>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
