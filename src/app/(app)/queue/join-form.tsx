"use client";

import { useFormState } from "react-dom";
import { joinQueueAction } from "@/actions/queue";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";

export function JoinQueueForm({ captainTeams }: { captainTeams: Array<{ id: string; name: string; format: string }> }) {
  const [state, formAction] = useFormState(joinQueueAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="kind">Anmäler som</Label>
        <Select id="kind" name="kind" defaultValue="solo">
          <option value="solo">Solo (jag som spelare)</option>
          <option value="group">Grupp (några kompisar — placeras in i lag)</option>
          <option value="team" disabled={!captainTeams.length}>
            Helt lag {captainTeams.length === 0 ? "(du är inte captain)" : ""}
          </option>
        </Select>
      </div>

      {captainTeams.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="teamId">Lag (om "Helt lag")</Label>
          <Select id="teamId" name="teamId" defaultValue="">
            <option value="">— välj —</option>
            {captainTeams.map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.format})</option>
            ))}
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="format">Format</Label>
          <Select id="format" name="format" defaultValue="7v7">
            <option value="5v5">5v5</option>
            <option value="7v7">7v7</option>
            <option value="11v11">11v11</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tier">Nivå</Label>
          <Select id="tier" name="tier" defaultValue="casual">
            <option value="casual">Casual (för skoj)</option>
            <option value="ranked">Ranked (påverkar ELO)</option>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="availableFrom">Tillgänglig från</Label>
          <Input id="availableFrom" name="availableFrom" type="datetime-local" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="availableTo">Till</Label>
          <Input id="availableTo" name="availableTo" type="datetime-local" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="preferredCity">Stad (valfritt)</Label>
        <Input id="preferredCity" name="preferredCity" placeholder="Göteborg" />
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-400">Du är i kön!</p>}
      <SubmitButton className="w-full">Ställ i kö</SubmitButton>
    </form>
  );
}
