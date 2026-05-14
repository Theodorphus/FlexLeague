import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { ReportResultForm } from "./report-form";
import { ConfirmResultButton } from "./confirm-button";
import { BibRequestButton } from "./bib-request-button";
import { MatchNoteForm } from "./match-note-form";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("matches")
    .select("home:home_team_id(name), away:away_team_id(name)")
    .eq("id", params.id)
    .single();
  if (!data) return { title: "Match" };
  const home = (data.home as any)?.name ?? "?";
  const away = (data.away as any)?.name ?? "?";
  return { title: `${home} vs ${away}`, description: `Matchdetaljer för ${home} mot ${away} på FlexLeague.` };
}

const STATUS_LABELS: Record<string, string> = {
  pending:               "Väntar på tid",
  scheduled:             "Inplanerad",
  awaiting_confirmation: "Väntar på bekräftelse",
  played:                "Spelad",
  cancelled:             "Inställd",
  disputed:              "Tvist",
};

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: "Målvakt",
  defender:   "Försvarare",
  midfielder: "Mittfältare",
  forward:    "Forward",
  any:        "Valfri",
};

const COLOR_META: Record<string, { label: string; dot: string; note?: string }> = {
  white:  { label: "Vit",     dot: "bg-white border border-border" },
  black:  { label: "Svart",   dot: "bg-zinc-900" },
  red:    { label: "Röd",     dot: "bg-red-500" },
  blue:   { label: "Blå",     dot: "bg-blue-500" },
  yellow: { label: "Gul",     dot: "bg-yellow-400" },
  green:  { label: "Grön",    dot: "bg-green-500" },
  orange: { label: "Orange",  dot: "bg-orange-500" },
  purple: { label: "Lila",    dot: "bg-purple-500" },
  bib:    { label: "Väst",    dot: "bg-amber-400", note: "Admin tar med västar" },
};

function ColorChip({ color }: { color: string | null }) {
  if (!color) return null;
  const meta = COLOR_META[color];
  if (!meta) return null;
  return (
    <span className="flex items-center gap-1.5 text-sm font-medium">
      <span className={`h-3 w-3 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
      {meta.note && <span className="text-xs text-muted-foreground">({meta.note})</span>}
    </span>
  );
}

export default async function MatchPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: match } = await supabase
    .from("matches")
    .select("*, home:home_team_id(id, name), away:away_team_id(id, name), home_note, away_note")
    .eq("id", params.id)
    .single();
  if (!match) notFound();

  // Hämta spelare i båda lagen med position
  const { data: members } = await supabase
    .from("team_members")
    .select("team_id, role, profiles(id, display_name, elo, position)")
    .in("team_id", [match.home_team_id, match.away_team_id]);

  const homePlayers = (members ?? []).filter((m: any) => m.team_id === match.home_team_id);
  const awayPlayers = (members ?? []).filter((m: any) => m.team_id === match.away_team_id);

  let isCaptain = false;
  let isReporter = false;
  let captainSide: "home" | "away" | null = null;
  if (user) {
    const { data: cap } = await supabase
      .from("team_members")
      .select("team_id")
      .eq("profile_id", user.id)
      .eq("role", "captain")
      .in("team_id", [match.home_team_id, match.away_team_id]);
    isCaptain  = !!cap?.length;
    isReporter = match.reported_by === user.id;
    if (cap?.length) {
      captainSide = cap[0]?.team_id === match.home_team_id ? "home" : "away";
    }
  }

  const canReport  = isCaptain && match.status !== "played" && match.status !== "awaiting_confirmation";
  const canConfirm = isCaptain && !isReporter && match.status === "awaiting_confirmation";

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
              : match.scheduled_at
              ? `Planerad ${formatDateTime(match.scheduled_at)}`
              : "Tid ej fastställd"}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge variant={match.tier === "ranked" ? "default" : "secondary"}>{match.tier === "ranked" ? "Tävling" : "För skoj"}</Badge>
          <Badge variant="outline">{match.format}</Badge>
          <Badge variant="outline">{STATUS_LABELS[match.status] ?? match.status}</Badge>
        </div>
      </div>

      {/* Lagfärger */}
      {(match.home_color || match.away_color) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kläder</CardTitle>
            <CardDescription>Förväntat klädesplagg per lag.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{match.home.name}</p>
                <ColorChip color={match.home_color} />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{match.away.name}</p>
                <ColorChip color={match.away_color} />
              </div>
            </div>
            {/* Väst-begäran — visas bara om matchen inte är spelad och du är captain */}
            {isCaptain && captainSide && match.status !== "played" && (
              <BibRequestButton matchId={match.id} side={captainSide} />
            )}
            {match.bib_request && (
              <p className="text-xs text-amber-400">
                ⚠ Västar begärda av {match.bib_request === "both" ? "båda lagen" : match.bib_request === "home" ? match.home.name : match.away.name}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Resultat */}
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

      {/* Awaiting confirmation */}
      {match.status === "awaiting_confirmation" && (
        <Card>
          <CardHeader>
            <CardTitle>Inväntar bekräftelse</CardTitle>
            <CardDescription>
              Resultatet {match.home_score}–{match.away_score} är rapporterat.
              Motståndarlaget måste bekräfta innan det räknas.
            </CardDescription>
          </CardHeader>
          {canConfirm && (
            <CardContent>
              <ConfirmResultButton matchId={match.id} />
            </CardContent>
          )}
        </Card>
      )}

      {/* Rapportera */}
      {canReport && (
        <Card>
          <CardHeader>
            <CardTitle>Rapportera resultat</CardTitle>
            <CardDescription>Motståndarlaget bekräftar efteråt.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportResultForm matchId={match.id} homeName={match.home.name} awayName={match.away.name} />
          </CardContent>
        </Card>
      )}

      {/* Matchnoteringar */}
      {match.status === "played" && (match.home_note || match.away_note || isCaptain) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Noteringar</CardTitle>
            <CardDescription>Lagets kommentar efter matchen.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Hemmalaget */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{match.home.name}</p>
              {captainSide === "home"
                ? <MatchNoteForm matchId={match.id} side="home" currentNote={match.home_note} />
                : match.home_note
                  ? <p className="text-sm">{match.home_note}</p>
                  : <p className="text-sm text-muted-foreground italic">Ingen notering.</p>
              }
            </div>
            {/* Bortalaget */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{match.away.name}</p>
              {captainSide === "away"
                ? <MatchNoteForm matchId={match.id} side="away" currentNote={match.away_note} />
                : match.away_note
                  ? <p className="text-sm">{match.away_note}</p>
                  : <p className="text-sm text-muted-foreground italic">Ingen notering.</p>
              }
            </div>
          </CardContent>
        </Card>
      )}

      {/* Spelare */}
      <div className="grid gap-4 md:grid-cols-2">
        <TeamRoster
          teamName={match.home.name}
          teamId={match.home.id}
          color={match.home_color}
          players={homePlayers}
        />
        <TeamRoster
          teamName={match.away.name}
          teamId={match.away.id}
          color={match.away_color}
          players={awayPlayers}
        />
      </div>
    </div>
  );
}

function TeamRoster({
  teamName,
  teamId,
  color,
  players,
}: {
  teamName: string;
  teamId: string;
  color: string | null;
  players: any[];
}) {
  const meta = color ? COLOR_META[color] : null;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base">
            <Link href={`/teams/${teamId}`} className="hover:underline">{teamName}</Link>
          </CardTitle>
          {meta && (
            <span className={`mt-1 flex items-center gap-1.5 text-xs text-muted-foreground`}>
              <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          )}
        </div>
        <span className="text-sm text-muted-foreground">{players.length} spelare</span>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {players.map((m: any) => (
          <div key={m.profiles?.id} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted/50">
            <div className="flex items-center gap-2">
              <span className="font-medium">{m.profiles?.display_name}</span>
              {m.role === "captain" && (
                <span className="text-xs text-muted-foreground">(C)</span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>{POSITION_LABELS[m.profiles?.position] ?? m.profiles?.position}</span>
              <span className="tabular-nums">{m.profiles?.elo} poäng</span>
            </div>
          </div>
        ))}
        {!players.length && (
          <p className="text-sm text-muted-foreground">Inga spelare hittade.</p>
        )}
      </CardContent>
    </Card>
  );
}
