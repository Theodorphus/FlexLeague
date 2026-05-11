-- FlexLeague – Row Level Security
-- Princip:
--   * Alla tabeller har RLS på.
--   * Läsning är generellt öppen för inloggade användare (community-app).
--   * Skrivning är låst till ägare/captain/sig själv.
--   * Service-role kringgår RLS automatiskt – används endast server-side
--     för matchmaking-jobb och ELO-uppdateringar.

alter table public.profiles     enable row level security;
alter table public.teams        enable row level security;
alter table public.team_members enable row level security;
alter table public.match_queue  enable row level security;
alter table public.matches      enable row level security;
alter table public.elo_history  enable row level security;

-- ---------------------------------------------------------------------------
-- PROFILES
-- ---------------------------------------------------------------------------
create policy "profiles: select all authed"
  on public.profiles for select
  to authenticated using (true);

create policy "profiles: insert self"
  on public.profiles for insert
  to authenticated with check (id = auth.uid());

create policy "profiles: update self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- TEAMS
-- ---------------------------------------------------------------------------
create policy "teams: select all authed"
  on public.teams for select
  to authenticated using (true);

create policy "teams: insert as self"
  on public.teams for insert
  to authenticated with check (created_by = auth.uid());

-- Endast captain kan uppdatera/radera laget.
create policy "teams: update by captain"
  on public.teams for update
  to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = teams.id and tm.profile_id = auth.uid() and tm.role = 'captain'
    )
  )
  with check (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = teams.id and tm.profile_id = auth.uid() and tm.role = 'captain'
    )
  );

create policy "teams: delete by captain"
  on public.teams for delete
  to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = teams.id and tm.profile_id = auth.uid() and tm.role = 'captain'
    )
  );

-- ---------------------------------------------------------------------------
-- TEAM MEMBERS
-- ---------------------------------------------------------------------------
create policy "team_members: select all authed"
  on public.team_members for select
  to authenticated using (true);

-- En användare kan gå med själv om laget är öppet, eller captain bjuder in.
create policy "team_members: insert self into open team"
  on public.team_members for insert
  to authenticated
  with check (
    profile_id = auth.uid()
    and exists (
      select 1 from public.teams t
      where t.id = team_members.team_id and t.is_open = true
    )
  );

create policy "team_members: insert by captain"
  on public.team_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = team_members.team_id
        and tm.profile_id = auth.uid()
        and tm.role = 'captain'
    )
  );

-- En användare kan lämna laget själv; captain kan kicka.
create policy "team_members: delete self"
  on public.team_members for delete
  to authenticated
  using (profile_id = auth.uid());

create policy "team_members: delete by captain"
  on public.team_members for delete
  to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = team_members.team_id
        and tm.profile_id = auth.uid()
        and tm.role = 'captain'
    )
  );

-- ---------------------------------------------------------------------------
-- MATCH QUEUE
-- ---------------------------------------------------------------------------
create policy "match_queue: select all authed"
  on public.match_queue for select
  to authenticated using (true);

create policy "match_queue: insert as self"
  on public.match_queue for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and (
      kind <> 'team'
      or exists (
        select 1 from public.team_members tm
        where tm.team_id = match_queue.team_id
          and tm.profile_id = auth.uid()
          and tm.role = 'captain'
      )
    )
  );

create policy "match_queue: update own"
  on public.match_queue for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "match_queue: delete own"
  on public.match_queue for delete
  to authenticated
  using (created_by = auth.uid());

-- ---------------------------------------------------------------------------
-- MATCHES
-- ---------------------------------------------------------------------------
create policy "matches: select all authed"
  on public.matches for select
  to authenticated using (true);

-- Klienten skapar INTE matcher direkt – det görs av server (service-role) via
-- matchmaking-flödet. Vi tillåter ingen insert från authenticated.

-- Captains i någotdera laget får uppdatera matchen (t.ex. rapportera resultat).
create policy "matches: update by captain of either team"
  on public.matches for update
  to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.profile_id = auth.uid()
        and tm.role = 'captain'
        and tm.team_id in (matches.home_team_id, matches.away_team_id)
    )
  )
  with check (
    exists (
      select 1 from public.team_members tm
      where tm.profile_id = auth.uid()
        and tm.role = 'captain'
        and tm.team_id in (matches.home_team_id, matches.away_team_id)
    )
  );

-- ---------------------------------------------------------------------------
-- ELO HISTORY
-- ---------------------------------------------------------------------------
create policy "elo_history: select all authed"
  on public.elo_history for select
  to authenticated using (true);

-- Skrivs endast av server (service-role).
