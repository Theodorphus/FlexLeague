"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { confirmInterestMatchAction, rejectInterestMatchAction } from "@/actions/matchmaking";

export function InterestActions({
  interestId,
  homeTeamId,
  awayTeamId,
  format,
  tier,
}: {
  interestId: string;
  homeTeamId: string;
  awayTeamId: string;
  format: string;
  tier: string;
}) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function confirm() {
    startTransition(async () => {
      const res = await confirmInterestMatchAction(interestId, homeTeamId, awayTeamId, format, tier);
      setMsg(res.error ? `Fel: ${res.error}` : "Match skapad!");
    });
  }

  function reject() {
    startTransition(async () => {
      const res = await rejectInterestMatchAction(interestId);
      setMsg(res.error ? `Fel: ${res.error}` : "Avvisad.");
    });
  }

  if (msg) return <p className="text-sm text-muted-foreground">{msg}</p>;

  return (
    <div className="flex gap-2">
      <Button size="sm" onClick={confirm} disabled={pending}>
        Bekräfta match
      </Button>
      <Button size="sm" variant="outline" onClick={reject} disabled={pending}>
        Avvisa
      </Button>
    </div>
  );
}
