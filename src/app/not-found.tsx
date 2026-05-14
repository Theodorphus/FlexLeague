import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center bg-background text-foreground">
      <div className="space-y-2">
        <p className="text-6xl font-extrabold text-primary">404</p>
        <h1 className="text-2xl font-bold">Sidan finns inte</h1>
        <p className="text-muted-foreground">Den här sidan verkar inte existera längre.</p>
      </div>
      <Link href="/dashboard">
        <Button>Till dashboard</Button>
      </Link>
    </div>
  );
}
