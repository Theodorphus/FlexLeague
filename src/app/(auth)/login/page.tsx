"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { signInAction } from "@/actions/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";

export default function LoginPage() {
  const [state, formAction] = useFormState(signInAction, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Logga in</CardTitle>
        <CardDescription>Välkommen tillbaka.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-post</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Lösenord</Label>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <SubmitButton className="w-full">Logga in</SubmitButton>
          <p className="text-center text-sm text-muted-foreground">
            Inget konto? <Link href="/signup" className="text-primary hover:underline">Skapa ett</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
