"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { signUpAction } from "@/actions/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { GoogleAuthButton } from "@/components/google-auth-button";

export default function SignUpPage() {
  const [state, formAction] = useFormState(signUpAction, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Skapa konto</CardTitle>
        <CardDescription>Gratis. Ingen bindning.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleAuthButton label="Skapa konto med Google" />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">eller med e-post</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayName">Visningsnamn</Label>
            <Input id="displayName" name="displayName" required minLength={2} maxLength={60} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-post</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Lösenord</Label>
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
            <p className="text-xs text-muted-foreground">Minst 8 tecken.</p>
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <SubmitButton className="w-full">Skapa konto</SubmitButton>
          <p className="text-center text-sm text-muted-foreground">
            Har redan ett konto? <Link href="/login" className="text-primary hover:underline">Logga in</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
