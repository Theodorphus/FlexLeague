"use client";

import { useFormState } from "react-dom";
import { updateProfileAction } from "@/actions/profile";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";

const POSITIONS = [
  { value: "goalkeeper", label: "Målvakt" },
  { value: "defender",   label: "Försvarare" },
  { value: "midfielder", label: "Mittfältare" },
  { value: "forward",    label: "Forward" },
  { value: "any",        label: "Valfri / Spelar var som helst" },
];

export function ProfileForm({
  defaultValues,
}: {
  defaultValues: { username: string; displayName: string; city: string; position: string };
}) {
  const [state, formAction] = useFormState(updateProfileAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="displayName">Visningsnamn</Label>
        <Input id="displayName" name="displayName" defaultValue={defaultValues.displayName} required minLength={2} maxLength={60} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="username">Användarnamn</Label>
        <div className="flex items-center">
          <span className="flex h-10 items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">@</span>
          <Input
            id="username"
            name="username"
            defaultValue={defaultValues.username}
            required
            minLength={3}
            maxLength={24}
            pattern="[a-zA-Z0-9_]+"
            className="rounded-l-none"
          />
        </div>
        <p className="text-xs text-muted-foreground">Används för spelarinbjudningar. Bara bokstäver, siffror och _.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="city">Stad</Label>
        <Input id="city" name="city" defaultValue={defaultValues.city} placeholder="Göteborg" maxLength={80} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="position">Föredragen position</Label>
        <Select id="position" name="position" defaultValue={defaultValues.position}>
          {POSITIONS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </Select>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok    && <p className="text-sm text-emerald-400">Profil uppdaterad!</p>}
      <SubmitButton className="w-full">Spara</SubmitButton>
    </form>
  );
}
