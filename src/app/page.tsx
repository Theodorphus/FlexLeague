import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Zap, Timer, ArrowRight, Check } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen overflow-x-hidden">
      {/* ── Navbar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/Flex Favicon.png"
              alt="FlexLeague"
              width={50}
              height={50}
              className="rounded-lg shrink-0"
            />
            <span className="text-lg font-bold tracking-tight">FlexLeague</span>
          </Link>
          <nav className="flex items-center gap-1">
            {user ? (
              <Link href="/dashboard">
                <Button size="sm" className="glow-primary px-3">Gå till appen</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="px-3">Logga in</Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm" className="glow-primary px-3">Kom igång</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative min-h-[90svh] flex items-center">
        <div className="absolute inset-0 z-0">
          <Image
            src="/FlexLeague Hero.png"
            alt="Fotboll på plan i solnedgång"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/20 md:from-background md:via-background/85 md:to-background/30" />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
        </div>

        <div className="container relative z-10 px-4 py-20 md:py-36">
          <div className="mb-5 inline-flex animate-fade-in items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary sm:text-sm sm:px-4">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse shrink-0" />
            7v7 · Nivåanpassat · Gratis
          </div>

          <h1 className="animate-fade-up max-w-3xl text-4xl font-extrabold tracking-tight leading-[1.1] sm:text-5xl md:text-7xl">
            Motionsfotboll på{" "}
            <span className="text-gradient">dina villkor</span>.
          </h1>

          <p className="mt-5 max-w-sm text-base text-muted-foreground animate-fade-up sm:max-w-xl sm:text-lg [animation-delay:100ms]">
            Ingen säsongsbindning. Skapa lag, ställ dig i kö när du kan spela,
            och möt motstånd på er nivå — automatiskt. Tävla på allvar eller spela bara för skoj.
          </p>

          <div className="mt-6 flex flex-col gap-3 animate-fade-up sm:flex-row [animation-delay:200ms]">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="glow-primary h-12 w-full px-6 text-base sm:w-auto">
                Skapa konto gratis
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="h-12 w-full px-6 text-base border-border/60 sm:w-auto">
                Logga in
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground animate-fade-up sm:text-sm [animation-delay:300ms]">
            {["Gratis", "Inga bindningstider", "Tävling eller skoj", "Nivåanpassat"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-primary shrink-0" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats-rad ──────────────────────────────────────────── */}
      <section className="border-y border-border/50 bg-muted/30">
        <div className="container grid grid-cols-3">
          {[
            { value: "7v7",       label: "Format" },
            { value: "Tävling",   label: "eller skoj" },
            { value: "Gratis",    label: "att börja" },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center py-6 text-center">
              <span className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{value}</span>
              <span className="mt-1 text-xs text-muted-foreground sm:text-sm">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="container px-4 py-16 md:py-24">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
            Allt du behöver för att spela mer fotboll
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Enkelt för spelaren. Kraftfullt under huven.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 80} />
          ))}
        </div>
      </section>

      {/* ── Hur det fungerar ───────────────────────────────────── */}
      <section className="border-t border-border/50 bg-muted/20 py-16 md:py-24">
        <div className="container px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">Hur det fungerar</h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">Tre steg från soffan till planen.</p>
          </div>
          <div className="relative grid gap-6 md:grid-cols-3 md:gap-8">
            <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block" />
            {[
              { step: "01", title: "Skapa konto & lag",   desc: "Registrera dig, bjud in dina polare och välj lagfärg. Tar två minuter." },
              { step: "02", title: "Ställ dig i kö",       desc: "Välj dag, tid och nivå. Vi hittar ett lag på er nivå automatiskt." },
              { step: "03", title: "Spela & följ din form", desc: "Admin bokar plan och tid. Rapportera resultatet och se hur ni utvecklas." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="relative flex gap-4 md:flex-col md:items-center md:gap-0 md:text-center">
                <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-background text-sm font-bold text-primary md:mb-4">
                  {step}
                </div>
                <div>
                  <h3 className="mb-1 font-semibold md:mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA-sektion ────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 md:py-28">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
        <div className="container relative z-10 flex flex-col items-center px-4 text-center">
          <h2 className="max-w-xs text-3xl font-extrabold tracking-tight sm:max-w-xl sm:text-4xl md:text-5xl">
            Redo att börja spela?
          </h2>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground sm:text-base">
            Gå med gratis idag och möt lag på er nivå — oavsett om ni spelar för skoj eller tävlar på allvar.
          </p>
          <Link href="/signup" className="mt-8 w-full sm:w-auto">
            <Button size="lg" className="glow-primary h-12 w-full px-8 text-base sm:w-auto">
              Skapa konto gratis
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-border/50 py-6">
        <div className="container flex flex-col items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:flex-row">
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
  { icon: Users,  title: "Solo, grupp eller lag",     desc: "Ställ dig i kö ensam, med tre polare eller hela laget. Systemet fyller på.", color: "text-blue-400",   bg: "bg-blue-500/10" },
  { icon: Zap,    title: "Nivåanpassad matchning",    desc: "Lag på liknande nivå möts automatiskt — rättvist och roligt varje gång.", color: "text-yellow-400", bg: "bg-yellow-500/10" },
  { icon: Timer,  title: "Flexibla tider",             desc: "Du sätter när du kan spela — förmiddag, kväll, vardag eller helg.", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { icon: Trophy, title: "Tävla eller spela för skoj", desc: "Välj tävlingsläge och klättra i tabellen, eller spela casual utan press.", color: "text-orange-400", bg: "bg-orange-500/10" },
];

function FeatureCard({ icon: Icon, title, desc, color, bg, delay }: {
  icon: React.ElementType; title: string; desc: string; color: string; bg: string; delay: number;
}) {
  return (
    <div className="card-hover group rounded-xl border border-border/60 bg-card p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg ${bg}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <h3 className="mb-1.5 font-semibold text-sm sm:text-base">{title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed sm:text-sm">{desc}</p>
    </div>
  );
}
