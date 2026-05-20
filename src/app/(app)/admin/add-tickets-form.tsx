"use client";

import { useState } from "react";
import { adminAddTicketsAction } from "@/actions/tickets";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface Player {
  id: string;
  username: string;
  display_name: string;
  ticket_balance: number;
}

export function AddTicketsForm({ players }: { players: Player[] }) {
  const [status, setStatus]     = useState<"idle" | "ok" | "error">("idle");
  const [message, setMessage]   = useState("");
  const [pending, setPending]   = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setStatus("idle");
    const form = e.currentTarget;
    const data = new FormData(form);
    const userId   = data.get("userId") as string;
    const quantity = parseInt(data.get("quantity") as string, 10);
    const note     = data.get("note") as string;

    const result = await adminAddTicketsAction(userId, quantity, note);
    setPending(false);
    if (result.error) {
      setStatus("error");
      setMessage(result.error);
    } else {
      setStatus("ok");
      setMessage("Biljetter tillagda!");
      form.reset();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="userId">Spelare *</Label>
        <select
          id="userId"
          name="userId"
          required
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Välj spelare...</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.display_name} (@{p.username}) – {p.ticket_balance} biljetter
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="quantity">Antal biljetter *</Label>
        <Input
          id="quantity"
          name="quantity"
          type="number"
          min="1"
          max="50"
          defaultValue="1"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Notering (t.ex. &quot;Swish 90kr 2026-05-19&quot;)</Label>
        <Input id="note" name="note" placeholder="Swish 90kr 2026-05-19" />
      </div>

      {status === "error" && <p className="text-sm text-destructive">{message}</p>}
      {status === "ok"    && <p className="text-sm text-emerald-400">{message}</p>}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Lägger till..." : "Lägg till biljetter"}
      </Button>
    </form>
  );
}
