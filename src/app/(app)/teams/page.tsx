import type { Metadata } from "next";
import Link from "next/link";
import { Users, Plus } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Lag",
  description: "Bläddra bland alla lag på FlexLeague eller skapa ett eget.",
};

export default async function TeamsPage() {
  const supabase = createSupabaseServerClient();
  const { data: teams } = await supabase
    .from("teams")
    .select("id, name, city, format, is_open, primary_color, team_members(count)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      {/* Sidhuvud */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-4 py-6 sm:px-6 sm:py-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent" />
        <div className="relative flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-medium text-emerald-400 mb-1">Community</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Lag</h1>
            <p className="mt-1 text-muted-foreground">Bläddra bland alla lag eller skapa ett eget.</p>
          </div>
          <Link href="/teams/new">
            <Button className="glow-primary">
              <Plus className="mr-2 h-4 w-4" />
              Nytt lag
            </Button>
          </Link>
        </div>
      </div>

      {/* Lagkort */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams?.map((t: any) => {
          const memberCount = t.team_members?.[0]?.count ?? 0;
          return (
            <Link key={t.id} href={`/teams/${t.id}`}>
              <div className="card-hover group relative overflow-hidden rounded-xl border border-border/60 bg-card p-5 hover:border-primary/40 transition-colors">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.03] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm shrink-0">
                        {(t.name as string).slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold leading-tight">{t.name}</div>
                        <div className="text-xs text-muted-foreground">{t.city ?? "Okänd stad"}</div>
                      </div>
                    </div>
                    {t.is_open && (
                      <Badge variant="success" className="text-xs shrink-0">Öppen</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border/40">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {memberCount} spelare
                    </span>
                    <span>{t.format}</span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
        {!teams?.length && (
          <div className="col-span-full">
            <EmptyState icon={Users} title="Inga lag än" description="Bli det första laget — skapa ett nu!" />
          </div>
        )}
      </div>
    </div>
  );
}
