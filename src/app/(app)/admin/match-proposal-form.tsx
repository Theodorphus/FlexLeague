"use client";

import { useFormState } from "react-dom";
import { createMatchProposalAction } from "@/actions/tickets";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";

export function MatchProposalForm() {
  const [state, formAction] = useFormState(createMatchProposalAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Titel *</Label>
        <Input id="title" name="title" placeholder="Onsdag 7v7 – Heden" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="venue">Plan / plats</Label>
        <Input id="venue" name="venue" placeholder="Heden IP, Göteborg" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="scheduledAt">Datum och tid *</Label>
        <input
          id="scheduledAt"
          name="scheduledAt"
          type="datetime-local"
          required
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm [color-scheme:dark] outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slotsTotal">Antal platser *</Label>
        <Input
          id="slotsTotal"
          name="slotsTotal"
          type="number"
          min="2"
          max="30"
          defaultValue="18"
          required
        />
        <p className="text-xs text-muted-foreground">Standard 18 (9 per lag)</p>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok    && <p className="text-sm text-emerald-400">Matchförslag skapat!</p>}
      <SubmitButton>Skapa matchförslag</SubmitButton>
    </form>
  );
}
