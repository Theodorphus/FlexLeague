import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { RsvpForm } from "./rsvp-form";

export default async function ProposalsPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: proposals }, { data: profile }, { data: myRsvps }] = await Promise.all([
    supabase
      .from("match_proposals")
      .select("id, title, venue, scheduled_at, slots_total, slots_filled, price_per_slot, status")
      .in("status", ["open", "confirmed"])
      .order("scheduled_at", { ascending: true }),
    supabase
      .from("profiles")
      .select("ticket_balance")
      .eq("id", user.id)
      .single(),
    supabase
      .from("proposal_rsvps")
      .select("proposal_id, slots, status")
      .eq("profile_id", user.id),
  ]);

  const rsvpMap = new Map(myRsvps?.map((r) => [r.proposal_id, r]) ?? []);
  const balance = profile?.ticket_balance ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Matchförslag</h1>
          <p className="text-muted-foreground">Tacka ja med dina biljetter. Du kan ta med vänner.</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-bold">{balance}</p>
          <p className="text-sm text-muted-foreground">biljetter kvar</p>
        </div>
      </div>

      {!proposals?.length && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Inga öppna matchförslag just nu. Håll utkik!
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {proposals?.map((p) => {
          const myRsvp    = rsvpMap.get(p.id);
          const available = p.slots_total - p.slots_filled;
          const full      = available <= 0;
          const confirmed = p.status === "confirmed";

          return (
            <Card key={p.id} className={full || confirmed ? "opacity-75" : ""}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{p.title}</CardTitle>
                    <CardDescription>
                      {formatDateTime(p.scheduled_at)}
                      {p.venue ? ` · ${p.venue}` : ""}
                    </CardDescription>
                  </div>
                  <Badge variant={confirmed ? "default" : full ? "warning" : "secondary"}>
                    {confirmed ? "Bekräftad" : full ? "Fullt" : "Öppen"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">{p.slots_filled}</span>/{p.slots_total} platser
                  </div>
                  <p className="text-sm text-muted-foreground">{p.price_per_slot} kr/plats</p>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, (p.slots_filled / p.slots_total) * 100)}%` }}
                  />
                </div>
              </CardHeader>

              <CardContent>
                {myRsvp ? (
                  <div className="space-y-2">
                    <p className="text-sm text-emerald-400 font-medium">
                      Du är inbokad – {myRsvp.slots} plats{myRsvp.slots > 1 ? "er" : ""}
                    </p>
                    {!confirmed && (
                      <RsvpForm proposalId={p.id} mode="cancel" currentSlots={myRsvp.slots} balance={balance} />
                    )}
                  </div>
                ) : (
                  !full && !confirmed && (
                    <RsvpForm proposalId={p.id} mode="accept" currentSlots={0} balance={balance} maxSlots={Math.min(5, available)} />
                  )
                )}
                {full && !myRsvp && (
                  <p className="text-sm text-muted-foreground">Fullt – inga platser kvar.</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
