import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { ADMIN_EMAIL } from "@/lib/env";
import { MobileNav, DesktopNavLink } from "./nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, elo, ticket_balance")
    .eq("id", user.id)
    .single();

  const isAdmin = user.email === ADMIN_EMAIL;

  const navLinks = [
    { href: "/dashboard",          label: "Dashboard" },
    { href: "/players",            label: "Spelare" },
    { href: "/teams",              label: "Lag" },
    { href: "/queue",              label: "Kö" },
    { href: "/matches",            label: "Matcher" },
    { href: "/matches/proposals",  label: "Spelförslag" },
    { href: "/tickets",            label: "Biljetter" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image src="/Flex Favicon.png" alt="FlexLeague" width={43} height={43} className="rounded-lg" />
            <span className="font-bold tracking-tight">FlexLeague</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map(({ href, label }) => (
              <DesktopNavLink key={href} href={href}>{label}</DesktopNavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/profile"
              className="hidden text-sm text-muted-foreground hover:text-foreground transition-colors md:inline"
            >
              {profile?.display_name} · {profile?.elo ?? 1200} · {profile?.ticket_balance ?? 0} biljetter
            </Link>
            <form action={signOutAction}>
              <Button variant="ghost" size="sm" type="submit">Logga ut</Button>
            </form>
            {/* Mobile hamburger */}
            <MobileNav links={navLinks} />
          </div>
        </div>
      </header>
      <main className="page-bg min-h-[calc(100vh-4rem)]">
        <div className="container px-4 py-6 sm:px-6 sm:py-8 pb-safe">{children}</div>
      </main>
    </div>
  );
}
