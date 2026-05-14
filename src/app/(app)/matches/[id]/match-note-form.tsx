"use client";

import { useState, useTransition } from "react";
import { saveMatchNoteAction } from "@/actions/matches";

export function MatchNoteForm({
  matchId,
  side,
  currentNote,
}: {
  matchId: string;
  side: "home" | "away";
  currentNote: string | null;
}) {
  const [note, setNote]           = useState(currentNote ?? "");
  const [saved, setSaved]         = useState(false);
  const [err, setErr]             = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await saveMatchNoteAction(matchId, side, note);
      if (res.error) { setErr(res.error); setSaved(false); }
      else            { setSaved(true);   setErr(null); setTimeout(() => setSaved(false), 2000); }
    });
  }

  return (
    <div className="space-y-2">
      <textarea
        value={note}
        onChange={(e) => { setNote(e.target.value); setSaved(false); }}
        maxLength={300}
        rows={3}
        placeholder="Bra match! Rematch snart?"
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{note.length}/300</span>
        <div className="flex items-center gap-2">
          {saved && <span className="text-xs text-emerald-400">Sparat!</span>}
          {err   && <span className="text-xs text-destructive">{err}</span>}
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity disabled:opacity-50"
          >
            Spara notering
          </button>
        </div>
      </div>
    </div>
  );
}
