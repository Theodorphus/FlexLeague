-- FlexLeague – initial schema
-- All ID:n är uuid. Domänspecifika enums för status så vi inte får skräp i kolumnerna.
-- profiles.id = auth.users.id (1:1). Vi använder Supabase Auth för identitet.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------------
create type player_position as enum ('goalkeeper', 'defender', 'midfielder', 'forward', 'any');
create type team_role       as enum ('captain', 'member');
create type queue_kind      as enum ('solo', 'group', 'team');
create type queue_status    as enum ('waiting', 'matched', 'cancelled', 'expired');
create type match_status    as enum ('pending', 'scheduled', 'played', 'cancelled', 'disputed');
create type match_format    as enum ('5v5', '7v7', '11v11');
create type division_tier   as enum ('casual', 'ranked');

-- ---------------------------------------------------------------------------
-- PROFILES
-- ---------------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  username        text unique not null check (char_length(username) between 3 and 24),
  display_name    text not null check (char_length(display_name) between 2 and 60),
  city            text,
  position        player_position not null default 'any',
  elo             integer not null default 1200 check (elo between 0 and 4000),
  matches_played  integer not null default 0,
  wins            integer not null default 0,
  draws           integer not null default 0,
  losses         integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index profiles_elo_idx on public.profiles (elo desc);

-- ---------------------------------------------------------------------------
-- TEAMS
-- ---------------------------------------------------------------------------
create table public.teams (
  id           uuid primary key default gen_random_uuid(),
  name         text unique not null check (char_length(name) between 2 and 40),
  slug         text unique not null,
  city         text,
  created_by   uuid not null references public.profiles(id) on delete restrict,
  format       match_format not null default '7v7',
  is_open      boolean not null default true, -- öppen för spelare att ansöka
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index teams_created_by_idx on public.teams (created_by);

create table public.team_members (
  team_id    uuid not null references public.teams(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role       team_role not null default 'member',
  joined_at  timestamptz not null default now(),
  primary key (team_id, profile_id)
);
create index team_members_profile_idx on public.team_members (profile_id);

-- ---------------------------------------------------------------------------
-- MATCH QUEUE
--   En post per "ready"-signal. Kan vara solo (en spelare), grupp (lös grupp),
--   eller team (existerande lag). När matchmaking parar ihop två poster
--   skapas en match och båda posternas status sätts till 'matched'.
-- ---------------------------------------------------------------------------
create table public.match_queue (
  id              uuid primary key default gen_random_uuid(),
  kind            queue_kind not null,
  team_id         uuid references public.teams(id) on delete cascade,
  created_by      uuid not null references public.profiles(id) on delete cascade,
  format          match_format not null default '7v7',
  tier            division_tier not null default 'casual',
  -- tillgängliga tider: array av tidsfönster. Tom = "när som helst".
  available_from  timestamptz,
  available_to    timestamptz,
  preferred_city  text,
  status          queue_status not null default 'waiting',
  matched_into    uuid references public.matches(id) on delete set null, -- circular FK fixas nedan
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint queue_team_required_when_team_kind
    check (kind <> 'team' or team_id is not null)
);
create index match_queue_status_idx on public.match_queue (status, tier, format);
create index match_queue_team_idx   on public.match_queue (team_id);

-- ---------------------------------------------------------------------------
-- MATCHES
-- ---------------------------------------------------------------------------
create table public.matches (
  id              uuid primary key default gen_random_uuid(),
  home_team_id    uuid not null references public.teams(id) on delete restrict,
  away_team_id    uuid not null references public.teams(id) on delete restrict,
  format          match_format not null,
  tier            division_tier not null,
  scheduled_at    timestamptz,
  venue           text,
  status          match_status not null default 'pending',
  home_score      integer check (home_score is null or home_score >= 0),
  away_score      integer check (away_score is null or away_score >= 0),
  reported_by     uuid references public.profiles(id) on delete set null,
  confirmed_by    uuid references public.profiles(id) on delete set null,
  played_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint different_teams check (home_team_id <> away_team_id),
  constraint score_consistency check (
    (status in ('played') and home_score is not null and away_score is not null)
    or (status not in ('played') and (home_score is null or away_score is null) is not false)
  )
);
create index matches_status_idx       on public.matches (status, scheduled_at);
create index matches_home_team_idx    on public.matches (home_team_id);
create index matches_away_team_idx    on public.matches (away_team_id);

-- Sätt match_queue.matched_into FK nu när matches finns
alter table public.match_queue
  drop constraint if exists match_queue_matched_into_fkey,
  add  constraint match_queue_matched_into_fkey
    foreign key (matched_into) references public.matches(id) on delete set null;

-- ---------------------------------------------------------------------------
-- ELO HISTORY
--   Audit-trail över ELO-förändringar per spelare per match.
-- ---------------------------------------------------------------------------
create table public.elo_history (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  match_id    uuid not null references public.matches(id) on delete cascade,
  elo_before  integer not null,
  elo_after   integer not null,
  delta       integer generated always as (elo_after - elo_before) stored,
  created_at  timestamptz not null default now(),
  unique (profile_id, match_id)
);
create index elo_history_profile_idx on public.elo_history (profile_id, created_at desc);

-- ---------------------------------------------------------------------------
-- TRIGGERS
-- ---------------------------------------------------------------------------

-- Auto-update updated_at
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_set_updated_at    before update on public.profiles    for each row execute function public.tg_set_updated_at();
create trigger teams_set_updated_at       before update on public.teams       for each row execute function public.tg_set_updated_at();
create trigger match_queue_set_updated_at before update on public.match_queue for each row execute function public.tg_set_updated_at();
create trigger matches_set_updated_at     before update on public.matches     for each row execute function public.tg_set_updated_at();

-- När en ny auth-användare skapas → skapa motsvarande profile-row.
-- Användarnamn defaultar till "user_<6-tecken>" och kan ändras senare i appen.
create or replace function public.tg_create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  fallback_username text;
  fallback_display  text;
begin
  fallback_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
  fallback_display  := coalesce(new.raw_user_meta_data->>'display_name', fallback_username);
  insert into public.profiles (id, username, display_name)
  values (new.id, fallback_username, fallback_display)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.tg_create_profile_for_new_user();

-- När ett team skapas: ägaren blir automatiskt captain.
create or replace function public.tg_team_owner_as_captain()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.team_members (team_id, profile_id, role)
  values (new.id, new.created_by, 'captain')
  on conflict do nothing;
  return new;
end $$;

create trigger teams_owner_as_captain
  after insert on public.teams
  for each row execute function public.tg_team_owner_as_captain();
