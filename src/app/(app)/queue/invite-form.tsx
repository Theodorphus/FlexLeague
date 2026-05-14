"use client";

import { useState, useTransition } from "react";
import { invitePlayerAction } from "@/actions/invites";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function InviteForm({ queueId }: { queueId: string }) {
  const [username, setUsername]   = useState("");
  const [msg, setMsg]             = useState<string | null>(null);
  const [isError, setIsError]     = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const res = await invitePlayerAction(queueId, username);
      if (res.error) {
        setMsg(res.error);
        setIsError(true);
      } else {
        setMsg("Inbjudan skickad!");
        setIsError(false);
        setUsername("");
      }
      setTimeout(() => setMsg(null), 3000);
    });
  }

  return (
    <div className="space-y-2 pt-2 border-t border-border mt-3">
      <p className="text-xs font-medium text-muted-foreground">Bjud in spelare via användarnamn</p>
      <div className="flex gap-2">
        <Input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="användarnamn"
          className="h-8 text-sm"
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <Button size="sm" disabled={pending || !username.trim()} onClick={submit}>
          Bjud in
        </Button>
      </div>
      {msg && (
        <p className={`text-xs ${isError ? "text-destructive" : "text-emerald-400"}`}>{msg}</p>
      )}
    </div>
  );
}
