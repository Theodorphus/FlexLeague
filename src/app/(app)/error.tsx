"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({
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
    <div className="flex flex-col items-center justify-center gap-6 py-24 text-center">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">Något gick fel</h2>
        <p className="text-muted-foreground">Prova att ladda om sidan.</p>
      </div>
      <Button onClick={reset}>Försök igen</Button>
    </div>
  );
}
