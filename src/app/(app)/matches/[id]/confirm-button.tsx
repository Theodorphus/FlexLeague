"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { confirmResultAction } from "@/actions/results";

export function ConfirmResultButton({ matchId }: { matchId: string }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await confirmResultAction(matchId);
            setMsg(res.error ? `Fel: ${res.error}` : "Resultat bekräftat!");
          })
        }
      >
        Bekräfta resultat
      </Button>
    </div>
  );
}
