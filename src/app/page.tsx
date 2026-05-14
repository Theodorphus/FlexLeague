import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Zap, Timer, ArrowRight, Check } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-hidden">
      {/* ── Navbar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-black text-primary-foreground">FL</span>
            </div>
            <span className="text-lg font-bold tracking-tight">FlexLeague</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">Logga in</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="glow-primary">Kom igång gratis</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative min-h-[85vh] flex items-center">
        {/* Bakgrundsbild */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/FlexLeague Hero.png"
            alt="Fotboll på plan i solnedgång"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
          {/* Gradient-overlay: mörk vänster för text, tonad höger */}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30" />
          {/* Nedre fade mot nästa sektion */}
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent" />
        </div>

        <div className="container relative z-10 py-28 md:py-36">
          {/* Pill-badge */}
          <div className="mb-6 inline-flex animate-fade-in items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            7v7 · ELO-matchmaking · Gratis att gå med
          </div>

          <h1 className="animate-fade-up max-w-3xl text-5xl font-extrabold tracking-tight md:text-7xl leading-[1.08]">
            Motionsfotboll på{" "}
            <span className="text-gradient">dina villkor</span>.
          </h1>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground animate-fade-up [animation-delay:100ms]">
            Ingen säsongsbindning. Inga walkovers. Skapa lag, ställ dig i kö när
            du kan spela, och matchas mot motstånd på din nivå — automatiskt.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 animate-fade-up [animation-delay:200ms]">
            <Link href="/signup">
              <Button size="lg" className="glow-primary h-12 px-6 text-base">
                Skapa konto
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-12 px-6 text-base border-border/60">
                Jag har redan ett konto
              </Button>
            </Link>
          </div>

          {/* Trust-prickar */}
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground animate-fade-up [animation-delay:300ms]">
            {["Gratis att gå med", "Inga bindningstider", "ELO-rankat", "Casual & Ranked"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-primary" />
                {t}
              </span>
            ))}
          </div>
        </div>

      </section>

      {/* ── Stats-rad ──────────────────────────────────────────── */}
      <section className="border-y border-border/50 bg-muted/30">
        <div className="container grid grid-cols-2 gap-px md:grid-cols-4">
          {[
            { value: "7v7",      label: "Format" },
            { value: "1200",     label: "Start-ELO" },
            { value: "Casual",   label: "& Ranked" },
            { value: "Gratis",   label: "att börja" },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center py-8 text-center">
              <span className="text-3xl font-extrabold tracking-tight text-foreground">{value}</span>
              <span className="mt-1 text-sm text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="container py-24">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Allt du behöver för att spela mer fotboll
          </h2>
          <p className="mt-3 text-muted-foreground">
            Enkelt för spelaren. Kraftfullt under huven.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 80} />
          ))}
        </div>
      </section>

      {/* ── Hur det fungerar ───────────────────────────────────── */}
      <section className="border-t border-border/50 bg-muted/20 py-24">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Hur det fungerar</h2>
            <p className="mt-3 text-muted-foreground">Tre steg från soffan till planen.</p>
          </div>

          <div className="relative grid gap-8 md:grid-cols-3">
            {/* Sammanbindande linje på desktop */}
            <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block" />

            {[
              { step: "01", title: "Skapa konto & lag",   desc: "Registrera dig, bjud in dina polare och välj lagfärg. Tar två minuter." },
              { step: "02", title: "Ställ i kö",          desc: "Välj dag, tid och nivå. Vi hittar ett lag på er nivå automatiskt." },
              { step: "03", title: "Spela & rankas",       desc: "Admin bokar plan och tid. Rapportera resultatet, ELO uppdateras." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="relative flex flex-col items-center text-center">
                <div className="relative z-10 mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-primary/40 bg-background text-sm font-bold text-primary">
                  {step}
                </div>
                <h3 className="mb-2 font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA-sektion ────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-28">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
        <div className="container relative z-10 flex flex-col items-center text-center">
          <h2 className="max-w-xl text-4xl font-extrabold tracking-tight md:text-5xl">
            Redo att börja spela?
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Gå med gratis idag och matchas mot lag på din nivå inom kort.
          </p>
          <Link href="/signup" className="mt-8">
            <Button size="lg" className="glow-primary h-12 px-8 text-base">
              Skapa konto gratis
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-border/50 py-8">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <span>© 2026 FlexLeague</span>
          <div className="flex gap-4">
            <Link href="/login"  className="hover:text-foreground transition-colors">Logga in</Link>
            <Link href="/signup" className="hover:text-foreground transition-colors">Skapa konto</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

const FEATURES = [
  {
    icon: Users,
    title: "Solo, grupp eller lag",
    desc: "Ställ dig i kö ensam, med tre polare eller hela laget. Systemet fyller på med rätt spelare.",
    color: "text-blue-400",
    bg:    "bg-blue-500/10",
  },
  {
    icon: Zap,
    title: "ELO-matchmaking",
    desc: "Lag på samma nivå paras automatiskt. Ranked påverkar ELO, casual är för skoj.",
    color: "text-yellow-400",
    bg:    "bg-yellow-500/10",
  },
  {
    icon: Timer,
    title: "Flexibla tider",
    desc: "Du sätter när du kan spela — förmiddag, kväll, vardag eller helg. Ingen fast säsong.",
    color: "text-emerald-400",
    bg:    "bg-emerald-500/10",
  },
  {
    icon: Trophy,
    title: "Säsonger & ranking",
    desc: "Klättra i ranked-listan. Topplagen belönas i slutet av säsongen.",
    color: "text-orange-400",
    bg:    "bg-orange-500/10",
  },
];

function FeatureCard({
  icon: Icon,
  title,
  desc,
  color,
  bg,
  delay,
}: {
  icon: React.ElementType;
  title: string;
  desc: string;
  color: string;
  bg: string;
  delay: number;
}) {
  return (
    <div
      className="card-hover group rounded-xl border border-border/60 bg-card p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg ${bg}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}
