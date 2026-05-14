"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { signInAction } from "@/actions/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { GoogleAuthButton } from "@/components/google-auth-button";

export default function LoginPage() {
  const [state, formAction] = useFormState(signInAction, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Logga in</CardTitle>
        <CardDescription>Välkommen tillbaka.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleAuthButton label="Logga in med Google" />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">eller med e-post</span>
          <div className="h-px flex-1 bg-border" />
        </div>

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
          <p className="text-center text-sm text-muted-foreground">
            <Link href="/reset-password" className="hover:text-foreground underline">Glömt lösenord?</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
