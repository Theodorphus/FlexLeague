import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function TeamsPage() {
  const supabase = createSupabaseServerClient();
  const { data: teams } = await supabase
    .from("teams")
    .select("id, name, city, format, is_open, team_members(count)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lag</h1>
          <p className="text-muted-foreground">Bläddra eller skapa ett nytt.</p>
        </div>
        <Link href="/teams/new"><Button>Nytt lag</Button></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams?.map((t: any) => (
          <Link key={t.id} href={`/teams/${t.id}`}>
            <Card className="h-full transition-colors hover:bg-accent">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{t.name}</CardTitle>
                    <CardDescription>{t.city ?? "Okänd stad"}</CardDescription>
                  </div>
                  {t.is_open && <Badge variant="success">Öppen</Badge>}
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{t.format}</span>
                <span>{t.team_members?.[0]?.count ?? 0} medlemmar</span>
              </CardContent>
            </Card>
          </Link>
        ))}
        {!teams?.length && <p className="text-muted-foreground">Inga lag än. Bli först!</p>}
      </div>
    </div>
  );
}
