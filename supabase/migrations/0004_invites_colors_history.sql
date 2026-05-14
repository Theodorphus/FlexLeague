-- FlexLeague v4
-- 1. Hemfärg per lag (primary_color)
-- 2. Automatisk färgkonflikt-detektion hanteras i applagret
-- 3. Väst-begäran per match (bib_request)
-- 4. Spelarinbjudningar till grupp-kö (team_invites)
-- 5. Nav-länk till matchhistorik per lag (ingen ny tabell – queries mot matches)

-- ---------------------------------------------------------------------------
-- Hemfärg per lag
-- ---------------------------------------------------------------------------
alter table public.teams
  add column if not exists primary_color team_color default 'white';

-- ---------------------------------------------------------------------------
-- Väst-begäran: vilket lag saknar rätt färg
-- ---------------------------------------------------------------------------
create type bib_side as enum ('home', 'away', 'both');

alter table public.matches
  add column if not exists bib_request bib_side;

-- ---------------------------------------------------------------------------
-- Spelarinbjudningar (för grupp-anmälningar i kön)
-- ---------------------------------------------------------------------------
create type invite_status as enum ('pending', 'accepted', 'declined', 'expired');

create table public.team_invites (
  id            uuid primary key default gen_random_uuid(),
  queue_id      uuid not null references public.match_queue(id) on delete cascade,
  invited_by    uuid not null references public.profiles(id) on delete cascade,
  invitee_id    uuid not null references public.profiles(id) on delete cascade,
  status        invite_status not null default 'pending',
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default (now() + interval '48 hours'),
  unique (queue_id, invitee_id)
);
create index team_invites_invitee_idx on public.team_invites (invitee_id, status);
create index team_invites_queue_idx   on public.team_invites (queue_id);

alter table public.team_invites enable row level security;

create policy "team_invites_read" on public.team_invites
  for select to authenticated
  using (invited_by = auth.uid() or invitee_id = auth.uid());

create policy "team_invites_insert" on public.team_invites
  for insert to authenticated
  with check (invited_by = auth.uid());

create policy "team_invites_update" on public.team_invites
  for update to authenticated
  using (invitee_id = auth.uid());
