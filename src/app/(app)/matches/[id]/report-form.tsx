"use client";

import { useFormState } from "react-dom";
import { reportResultAction } from "@/actions/results";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";

export function ReportResultForm({
  matchId,
  homeName,
  awayName,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
}) {
  const [state, formAction] = useFormState(reportResultAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="matchId" value={matchId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="homeScore">{homeName}</Label>
          <Input id="homeScore" name="homeScore" type="number" min={0} max={99} required defaultValue={0} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="awayScore">{awayName}</Label>
          <Input id="awayScore" name="awayScore" type="number" min={0} max={99} required defaultValue={0} />
        </div>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-400">Resultat rapporterat.</p>}
      <SubmitButton>Rapportera</SubmitButton>
    </form>
  );
}
