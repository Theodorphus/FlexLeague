"use client";

import { useFormState } from "react-dom";
import { createVenueSlotAction } from "@/actions/admin";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";

export function VenueSlotForm() {
  const [state, formAction] = useFormState(createVenueSlotAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="venueName">Plan / arena *</Label>
          <Input id="venueName" name="venueName" placeholder="Heden IP" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">Stad</Label>
          <Input id="city" name="city" placeholder="Göteborg" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="venueAddress">Adress</Label>
        <Input id="venueAddress" name="venueAddress" placeholder="Stampgatan 1" />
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

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="format">Format *</Label>
          <Select id="format" name="format" defaultValue="7v7">
            <option value="7v7">7v7</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tier">Nivå (valfritt)</Label>
          <Select id="tier" name="tier" defaultValue="">
            <option value="">Båda</option>
            <option value="casual">Casual</option>
            <option value="ranked">Ranked</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Noteringar</Label>
        <Input id="notes" name="notes" placeholder="Konstgräs, omklädningsrum finns..." />
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-400">Slot skapad!</p>}
      <SubmitButton>Lägg ut tid</SubmitButton>
    </form>
  );
}
