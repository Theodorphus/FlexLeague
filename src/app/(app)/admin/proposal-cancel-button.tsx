"use client";

import { useState } from "react";
import { cancelMatchProposalAction } from "@/actions/tickets";
import { Button } from "@/components/ui/button";

export function ProposalCancelButton({ proposalId }: { proposalId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError]     = useState("");

  async function handleClick() {
    if (!confirm("Ställ in matchförslaget? Alla biljetter återbetalas.")) return;
    setPending(true);
    const result = await cancelMatchProposalAction(proposalId);
    setPending(false);
    if (result.error) setError(result.error);
  }

  return (
    <div className="space-y-1">
      <Button variant="destructive" size="sm" onClick={handleClick} disabled={pending}>
        {pending ? "Ställer in..." : "Ställ in"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
