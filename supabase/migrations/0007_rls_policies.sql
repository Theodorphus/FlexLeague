-- FlexLeague v7: RLS-policies som saknades
-- 1. match_queue: bara skaparen kan uppdatera (cancel/leave)
-- 2. teams: captain kan uppdatera primary_color och is_open
-- 3. matches: captain kan uppdatera (rapportera resultat, begära väst)

-- ---------------------------------------------------------------------------
-- match_queue: UPDATE bara för skaparen
-- ---------------------------------------------------------------------------
create policy "match_queue_update_own" on public.match_queue
  for update to authenticated
  using (created_by = auth.uid());

-- ---------------------------------------------------------------------------
-- teams: captain kan uppdatera sitt lag
-- ---------------------------------------------------------------------------
create policy "teams_update_captain" on public.teams
  for update to authenticated
  using (
    exists (
      select 1 from public.team_members
      where team_members.team_id = teams.id
        and team_members.profile_id = auth.uid()
        and team_members.role = 'captain'
    )
  );

-- ---------------------------------------------------------------------------
-- matches: captain i något av lagen kan uppdatera (score, bib_request, notes)
-- ---------------------------------------------------------------------------
create policy "matches_update_captain" on public.matches
  for update to authenticated
  using (
    exists (
      select 1 from public.team_members
      where team_members.team_id in (matches.home_team_id, matches.away_team_id)
        and team_members.profile_id = auth.uid()
        and team_members.role = 'captain'
    )
  );
