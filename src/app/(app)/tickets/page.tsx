import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TICKET_PACKS } from "@/lib/stripe";
import { env } from "@/lib/env";
import { BuyTicketsForm } from "./buy-tickets-form";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: { success?: string; cancelled?: string };
}) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: transactions }] = await Promise.all([
    supabase
      .from("profiles")
      .select("ticket_balance")
      .eq("id", user.id)
      .single(),
    supabase
      .from("ticket_transactions")
      .select("id, amount, type, note, created_at")
      .eq("profile_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const balance     = profile?.ticket_balance ?? 0;
  const stripeReady = !!env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  const TX_LABELS: Record<string, string> = {
    purchase_stripe:  "Köp (kort)",
    purchase_manual:  "Köp (Swish)",
    match_debit:      "Match",
    refund:           "Återbetalning",
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mina biljetter</h1>
        <p className="text-muted-foreground">Biljetter används för att boka plats i matcher.</p>
      </div>

      {searchParams.success && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          Betalning genomförd! Dina biljetter läggs till inom kort.
        </div>
      )}
      {searchParams.cancelled && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-400">
          Betalningen avbröts.
        </div>
      )}

      {/* Saldo */}
      <Card>
        <CardHeader>
          <CardTitle>Saldo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-5xl font-bold">{balance}</p>
          <p className="text-muted-foreground mt-1">biljetter kvar</p>
        </CardContent>
      </Card>

      {/* Köp med kort */}
      {stripeReady && (
        <Card>
          <CardHeader>
            <CardTitle>Köp biljetter – kort</CardTitle>
            <CardDescription>Säker betalning via Stripe. Biljetter läggs till direkt.</CardDescription>
          </CardHeader>
          <CardContent>
            <BuyTicketsForm packs={TICKET_PACKS as any} />
          </CardContent>
        </Card>
      )}

      {/* Köp via Swish */}
      <Card>
        <CardHeader>
          <CardTitle>Köp biljetter – Swish</CardTitle>
          <CardDescription>Swisha Theo, sedan lägger han till biljetterna manuellt.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-md bg-muted p-4 space-y-2 font-mono">
            <p>Swish-nummer: <span className="font-semibold">070-XXX XX XX</span></p>
            <p>Meddelande: <span className="font-semibold">ditt användarnamn + antal</span></p>
          </div>
          <div className="space-y-1 text-muted-foreground">
            {TICKET_PACKS.map((p) => (
              <div key={p.id} className="flex justify-between">
                <span>{p.quantity} biljett{p.quantity > 1 ? "er" : ""}</span>
                <span className="font-medium text-foreground">{p.price} kr</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            T.ex: &quot;johndoe 3&quot; för 3 biljetter (90 kr). Biljetter läggs till inom 24h.
          </p>
        </CardContent>
      </Card>

      {/* Transaktionshistorik */}
      <Card>
        <CardHeader>
          <CardTitle>Historik</CardTitle>
        </CardHeader>
        <CardContent>
          {!transactions?.length && (
            <p className="text-sm text-muted-foreground">Inga transaktioner ännu.</p>
          )}
          <div className="space-y-2">
            {transactions?.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant={tx.amount > 0 ? "secondary" : "outline"} className="w-24 justify-center">
                    {TX_LABELS[tx.type] ?? tx.type}
                  </Badge>
                  <span className="text-muted-foreground">{tx.note ?? ""}</span>
                </div>
                <span className={tx.amount > 0 ? "text-emerald-400 font-medium" : "text-muted-foreground"}>
                  {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
