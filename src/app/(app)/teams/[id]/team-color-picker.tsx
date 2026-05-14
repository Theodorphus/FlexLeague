"use client";

import { useState, useTransition } from "react";
import { setTeamColorAction } from "@/actions/teams";
import { cn } from "@/lib/utils";

const COLORS = [
  { value: "white",  label: "Vit",    cls: "bg-white border border-zinc-300" },
  { value: "black",  label: "Svart",  cls: "bg-zinc-900" },
  { value: "red",    label: "Röd",    cls: "bg-red-500" },
  { value: "blue",   label: "Blå",    cls: "bg-blue-500" },
  { value: "yellow", label: "Gul",    cls: "bg-yellow-400" },
  { value: "green",  label: "Grön",   cls: "bg-green-500" },
  { value: "orange", label: "Orange", cls: "bg-orange-500" },
  { value: "purple", label: "Lila",   cls: "bg-purple-500" },
  { value: "bib",    label: "Väst",   cls: "bg-amber-400" },
];

export function TeamColorPicker({
  teamId,
  currentColor,
}: {
  teamId: string;
  currentColor: string;
}) {
  const [selected, setSelected]    = useState(currentColor);
  const [saved, setSaved]          = useState(false);
  const [pending, startTransition] = useTransition();

  function pick(color: string) {
    setSelected(color);
    setSaved(false);
    startTransition(async () => {
      await setTeamColorAction(teamId, color);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Hemfärg</p>
      <div className="flex flex-wrap gap-2">
        {COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            disabled={pending}
            onClick={() => pick(c.value)}
            className={cn(
              "h-7 w-7 rounded-full transition-all",
              c.cls,
              selected === c.value
                ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110"
                : "opacity-60 hover:opacity-100"
            )}
          />
        ))}
      </div>
      {saved && <p className="text-xs text-emerald-400">Färg sparad!</p>}
    </div>
  );
}
