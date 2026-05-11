"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { joinTeamAction, leaveTeamAction } from "@/actions/teams";

export function JoinLeaveTeam({
  teamId,
  isMember,
  isOpen,
}: {
  teamId: string;
  isMember: boolean;
  isOpen: boolean;
}) {
  const [pending, startTransition] = useTransition();

  if (isMember) {
    return (
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => startTransition(async () => { await leaveTeamAction(teamId); })}
      >
        Lämna lag
      </Button>
    );
  }
  if (!isOpen) return null;
  return (
    <Button
      disabled={pending}
      onClick={() => startTransition(async () => { await joinTeamAction(teamId); })}
    >
      Gå med
    </Button>
  );
}
