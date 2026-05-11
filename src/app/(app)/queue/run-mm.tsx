"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { runMatchmakingAction } from "@/actions/matchmaking";

export function RunMatchmakingButton() {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => startTransition(async () => {
          const res = await runMatchmakingAction();
          if (res.error) setMsg(`Fel: ${res.error}`);
          else setMsg(`Skapade ${res.created ?? 0} matcher`);
        })}
      >
        Kör matchmaking nu
      </Button>
    </div>
  );
}
