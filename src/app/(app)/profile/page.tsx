import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, city, position, elo, matches_played, wins, draws, losses")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Min profil</h1>
        <p className="text-muted-foreground">Uppdatera din information.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "ELO",     value: profile?.elo ?? 1200 },
          { label: "Matcher", value: profile?.matches_played ?? 0 },
          { label: "Vinster", value: profile?.wins ?? 0 },
          { label: "Förluster", value: profile?.losses ?? 0 },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardHeader className="pb-1"><CardDescription>{label}</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-bold">{value}</div></CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Redigera profil</CardTitle>
          <CardDescription>Ändringar syns direkt i navbaren och på lagsidor.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            defaultValues={{
              username:    profile?.username ?? "",
              displayName: profile?.display_name ?? "",
              city:        profile?.city ?? "",
              position:    profile?.position ?? "any",
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
