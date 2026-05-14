"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import { joinQueueAction } from "@/actions/queue";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { cn } from "@/lib/utils";

const DAYS = [
  { value: "weekday", label: "Vardagar" },
  { value: "monday",  label: "Mån" },
  { value: "tuesday", label: "Tis" },
  { value: "wednesday", label: "Ons" },
  { value: "thursday", label: "Tor" },
  { value: "friday",  label: "Fre" },
  { value: "weekend", label: "Helg" },
  { value: "saturday", label: "Lör" },
  { value: "sunday",  label: "Sön" },
] as const;

const TIMES = [
  { value: "morning",   label: "Förmiddag", sub: "08–12" },
  { value: "afternoon", label: "Eftermiddag", sub: "12–17" },
  { value: "evening",   label: "Kväll", sub: "17–22" },
] as const;

function ToggleChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md border px-3 py-1.5 text-sm transition-colors select-none",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-muted/40 text-muted-foreground hover:border-primary/50 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

export function JoinQueueForm({
  captainTeams,
}: {
  captainTeams: Array<{ id: string; name: string; format: string }>;
}) {
  const [state, formAction] = useFormState(joinQueueAction, {});
  const [kind, setKind] = useState<"solo" | "group" | "team">("solo");
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("");

  function toggleDay(v: string) {
    setSelectedDays((prev) =>
      prev.includes(v) ? prev.filter((d) => d !== v) : [...prev, v]
    );
  }
  function toggleTime(v: string) {
    setSelectedTimes((prev) =>
      prev.includes(v) ? prev.filter((t) => t !== v) : [...prev, v]
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="availabilityDays" value={JSON.stringify(selectedDays)} />
      <input type="hidden" name="timeOfDay"        value={JSON.stringify(selectedTimes)} />
      <input type="hidden" name="preferredArea"    value={selectedArea} />

      <div className="space-y-2">
        <Label htmlFor="kind">Anmäler som</Label>
        <Select
          id="kind"
          name="kind"
          defaultValue="solo"
          onChange={(e) => setKind(e.target.value as "solo" | "group" | "team")}
        >
          <option value="solo">Solo (jag som spelare)</option>
          <option value="group">Grupp (några kompisar)</option>
          <option value="team" disabled={!captainTeams.length}>
            Helt lag {captainTeams.length === 0 ? "(du är inte captain)" : ""}
          </option>
        </Select>
      </div>

      {kind === "group" && (
        <div className="space-y-2">
          <Label htmlFor="groupSize">Antal spelare i gruppen</Label>
          <Input
            id="groupSize"
            name="groupSize"
            type="number"
            min={2}
            max={20}
            placeholder="t.ex. 5"
          />
          <p className="text-xs text-muted-foreground">
            Alla i gruppen behöver egna konton för att gå med i matchen.
          </p>
        </div>
      )}

      {kind === "team" && captainTeams.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="teamId">Lag</Label>
          <Select id="teamId" name="teamId" defaultValue="">
            <option value="">— välj —</option>
            {captainTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.format})
              </option>
            ))}
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="format">Format</Label>
          <Select id="format" name="format" defaultValue="7v7">
            <option value="7v7">7v7</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tier">Nivå</Label>
          <Select id="tier" name="tier" defaultValue="casual">
            <option value="casual">För skoj</option>
            <option value="ranked">Tävling</option>
          </Select>
        </div>
      </div>

      {/* Dag-preferenser */}
      <div className="space-y-2">
        <Label>Föreslagna dagar</Label>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <ToggleChip
              key={d.value}
              selected={selectedDays.includes(d.value)}
              onClick={() => toggleDay(d.value)}
            >
              {d.label}
            </ToggleChip>
          ))}
        </div>
        {selectedDays.length === 0 && (
          <p className="text-xs text-muted-foreground">Välj minst en dag.</p>
        )}
      </div>

      {/* Tid på dagen */}
      <div className="space-y-2">
        <Label>Tid på dagen</Label>
        <div className="rounded-lg border border-border bg-muted/40 divide-y divide-border overflow-hidden">
          {TIMES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => toggleTime(t.value)}
              className={cn(
                "flex w-full items-center justify-between px-4 py-3 text-sm transition-colors",
                selectedTimes.includes(t.value)
                  ? "bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <span className="font-medium">{t.label}</span>
              <span className="flex items-center gap-2 text-xs">
                {t.sub}
                {selectedTimes.includes(t.value) && (
                  <span className="h-2 w-2 rounded-full bg-primary" />
                )}
              </span>
            </button>
          ))}
        </div>
        {selectedTimes.length === 0 && (
          <p className="text-xs text-muted-foreground">Välj minst en tid.</p>
        )}
      </div>

      {/* Område */}
      <div className="space-y-2">
        <Label>Föredraget område i Göteborg</Label>
        <div className="flex flex-wrap gap-2">
          {[
            { value: "",         label: "Ingen preferens" },
            { value: "nordost",  label: "Nordost" },
            { value: "centrum",  label: "Centrum" },
            { value: "sydvast",  label: "Sydväst" },
            { value: "hisingen", label: "Hisingen" },
          ].map((a) => (
            <ToggleChip
              key={a.value}
              selected={selectedArea === a.value}
              onClick={() => setSelectedArea(a.value)}
            >
              {a.label}
            </ToggleChip>
          ))}
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-400">Du är i kön!</p>}
      <SubmitButton className="w-full">Ställ dig i kö</SubmitButton>
    </form>
  );
}
