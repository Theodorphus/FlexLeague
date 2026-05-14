"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="sv" className="dark">
      <body className="bg-background text-foreground antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Något gick fel</h1>
            <p className="text-muted-foreground max-w-md">
              Ett oväntat fel uppstod. Prova att ladda om sidan.
            </p>
          </div>
          <Button onClick={reset}>Försök igen</Button>
        </div>
      </body>
    </html>
  );
}
