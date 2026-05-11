"use client";

import { useFormState } from "react-dom";
import { createTeamAction } from "@/actions/teams";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";

export default function NewTeamPage() {
  const [state, formAction] = useFormState(createTeamAction, {});
  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Nytt lag</CardTitle>
          <CardDescription>Du blir automatiskt captain.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Lagnamn</Label>
              <Input id="name" name="name" required minLength={2} maxLength={40} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Stad</Label>
              <Input id="city" name="city" placeholder="Göteborg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <Select id="format" name="format" defaultValue="7v7">
                <option value="5v5">5v5</option>
                <option value="7v7">7v7</option>
                <option value="11v11">11v11</option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isOpen" defaultChecked className="h-4 w-4 rounded border-input" />
              Öppet för nya medlemmar
            </label>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <SubmitButton className="w-full">Skapa lag</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
