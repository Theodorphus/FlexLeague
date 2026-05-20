"use client";

import { useState } from "react";
import { rsvpProposalAction, cancelRsvpAction } from "@/actions/tickets";
import { Button } from "@/components/ui/button";

interface Props {
  proposalId:   string;
  mode:         "accept" | "cancel";
  currentSlots: number;
  balance:      number;
  maxSlots?:    number;
}

export function RsvpForm({ proposalId, mode, currentSlots, balance, maxSlots = 5 }: Props) {
  const [slots,   setSlots]   = useState(1);
  const [pending, setPending] = useState(false);
  const [error,   setError]   = useState("");

  async function handleAccept() {
    if (slots > balance) {
      setError(`Du har bara ${balance} biljetter`);
      return;
    }
    setPending(true);
    setError("");
    const result = await rsvpProposalAction(proposalId, slots);
    setPending(false);
    if (result.error) setError(result.error);
  }

  async function handleCancel() {
    if (!confirm("Ångra din bokning? Biljetterna återbetalas.")) return;
    setPending(true);
    setError("");
    const result = await cancelRsvpAction(proposalId);
    setPending(false);
    if (result.error) setError(result.error);
  }

  if (mode === "cancel") {
    return (
      <div className="space-y-1">
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={pending}>
          {pending ? "Ångrar..." : "Ångra bokning"}
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  const options = Array.from({ length: maxSlots }, (_, i) => i + 1);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Antal platser:</span>
        <div className="flex gap-1">
          {options.map((n) => (
            <button
              key={n}
              onClick={() => setSlots(n)}
              disabled={n > balance}
              className={`
                h-8 w-8 rounded-md text-sm font-medium border transition-colors
                ${slots === n
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:border-foreground/50"}
                ${n > balance ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}
              `}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Kostar {slots} biljett{slots > 1 ? "er" : ""} · du har {balance} kvar
      </p>
      <Button onClick={handleAccept} disabled={pending || slots > balance} className="w-full" size="sm">
        {pending ? "Bokar..." : `Tacka ja (${slots} plats${slots > 1 ? "er" : ""})`}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
