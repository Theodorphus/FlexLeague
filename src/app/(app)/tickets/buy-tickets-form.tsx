"use client";

import { useState } from "react";
import { createStripeCheckoutAction } from "@/actions/tickets";
import { Button } from "@/components/ui/button";

interface Pack {
  id: string;
  quantity: number;
  price: number;
  label: string;
}

export function BuyTicketsForm({ packs }: { packs: Pack[] }) {
  const [selected, setSelected] = useState<string>(packs[1]?.id ?? packs[0]?.id ?? "1");
  const [pending,  setPending]  = useState(false);
  const [error,    setError]    = useState("");

  async function handleCheckout() {
    setPending(true);
    setError("");
    try {
      await createStripeCheckoutAction(selected);
    } catch (e: unknown) {
      // Next.js redirect() throws — let it propagate
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("NEXT_REDIRECT")) throw e;
      setPending(false);
      setError(msg || "Något gick fel");
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {packs.map((pack) => (
          <button
            key={pack.id}
            onClick={() => setSelected(pack.id)}
            className={`
              rounded-lg border p-3 text-center transition-colors
              ${selected === pack.id
                ? "border-primary bg-primary/10"
                : "border-border hover:border-foreground/30"}
            `}
          >
            <p className="text-2xl font-bold">{pack.quantity}</p>
            <p className="text-xs text-muted-foreground">biljett{pack.quantity > 1 ? "er" : ""}</p>
            <p className="mt-1 text-sm font-semibold">{pack.price} kr</p>
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button onClick={handleCheckout} disabled={pending} className="w-full">
        {pending ? "Vidarebefordrar till Stripe..." : "Betala med kort"}
      </Button>
      <p className="text-xs text-center text-muted-foreground">
        Säker betalning via Stripe · Biljetter läggs till direkt
      </p>
    </div>
  );
}
