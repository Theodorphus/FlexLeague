"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { requestBibAction } from "@/actions/matches";

export function BibRequestButton({
  matchId,
  side,
}: {
  matchId: string;
  side: "home" | "away";
}) {
  const [done, setDone]           = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <p className="text-sm text-amber-400">
        Admin är notifierad — västar tas med till matchen.
      </p>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await requestBibAction(matchId, side);
          setDone(true);
        })
      }
    >
      Vi saknar rätt färg — ta med västar
    </Button>
  );
}
