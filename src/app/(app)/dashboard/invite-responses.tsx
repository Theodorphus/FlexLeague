"use client";

import { useTransition } from "react";
import { respondInviteAction } from "@/actions/invites";
import { Button } from "@/components/ui/button";

export function InviteResponder({
  invites,
}: {
  invites: Array<{ id: string; inviterName: string; queueKind: string }>;
}) {
  const [pending, startTransition] = useTransition();

  if (!invites.length) return null;

  return (
    <div className="space-y-2">
      {invites.map((inv) => (
        <div key={inv.id} className="flex items-center justify-between rounded-md border p-3">
          <div>
            <p className="text-sm font-medium">Inbjudan från {inv.inviterName}</p>
            <p className="text-xs text-muted-foreground">Grupp-anmälan till matchkön</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={pending}
              onClick={() => startTransition(async () => { await respondInviteAction(inv.id, true); })}
            >
              Acceptera
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => startTransition(async () => { await respondInviteAction(inv.id, false); })}
            >
              Avböj
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
