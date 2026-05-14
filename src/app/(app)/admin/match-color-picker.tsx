"use client";

import { useState, useTransition } from "react";
import { setMatchColorsAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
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

function ColorGrid({
  selected,
  onChange,
}: {
  selected: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          title={c.label}
          onClick={() => onChange(c.value)}
          className={cn(
            "h-7 w-7 rounded-full transition-all",
            c.cls,
            selected === c.value ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110" : "opacity-70 hover:opacity-100"
          )}
        />
      ))}
    </div>
  );
}

export function MatchColorPicker({
  matchId,
  homeName,
  awayName,
  initialHome,
  initialAway,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
  initialHome: string;
  initialAway: string;
}) {
  const [homeColor, setHomeColor] = useState(initialHome);
  const [awayColor, setAwayColor] = useState(initialAway);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const conflict = homeColor === awayColor && homeColor !== "bib";

  function save() {
    startTransition(async () => {
      const res = await setMatchColorsAction(matchId, homeColor, awayColor);
      setMsg(res.error ?? "Sparat!");
      setTimeout(() => setMsg(null), 2000);
    });
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground font-medium">{homeName}</p>
          <ColorGrid selected={homeColor} onChange={setHomeColor} />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground font-medium">{awayName}</p>
          <ColorGrid selected={awayColor} onChange={setAwayColor} />
        </div>
      </div>
      {conflict && (
        <p className="text-xs text-amber-400">
          ⚠ Samma färg — byt ett lag till Väst eller annan färg.
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={save} disabled={pending || conflict}>
          Spara färger
        </Button>
        {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
      </div>
    </div>
  );
}
