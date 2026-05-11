import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Users, Zap, Timer } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <header className="container flex items-center justify-between py-6">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary" />
          <span className="text-xl font-bold tracking-tight">FlexLeague</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link href="/login"><Button variant="ghost">Logga in</Button></Link>
          <Link href="/signup"><Button>Kom igång</Button></Link>
        </nav>
      </header>

      <section className="container py-20">
        <h1 className="max-w-3xl text-5xl font-extrabold tracking-tight md:text-6xl">
          Motionsfotboll på <span className="text-primary">dina villkor</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Ingen säsongsbindning. Inga walkovers. Skapa lag, ställ dig i kö när
          du kan spela, och matchas mot motstånd på din nivå — automatiskt.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup"><Button size="lg">Skapa konto</Button></Link>
          <Link href="/login"><Button size="lg" variant="outline">Jag har redan ett konto</Button></Link>
        </div>
      </section>

      <section className="container grid gap-4 pb-20 md:grid-cols-2 lg:grid-cols-4">
        <Feature icon={<Users />} title="Solo, grupp eller lag" desc="Ställ dig i kö ensam, med tre polare eller hela laget. Systemet fyller på." />
        <Feature icon={<Zap />} title="ELO-matchmaking" desc="Två 'ready' lag på samma nivå paras automatiskt. Inga ojämna matcher." />
        <Feature icon={<Timer />} title="Flexibla tider" desc="Du sätter när du kan spela. Systemet hittar planen och bokar tiden." />
        <Feature icon={<Trophy />} title="Säsonger & priser" desc="Casual för skoj. Ranked för uppflyttning. Topplagen vinner i slutet av säsongen." />
      </section>
    </main>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Card>
      <CardHeader>
        <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          {icon}
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{desc}</CardDescription>
      </CardHeader>
      <CardContent />
    </Card>
  );
}
