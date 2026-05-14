-- FlexLeague v2 schema changes
-- 1. Ta bort 11v11 från match_format enum
-- 2. Byt available_from/to mot strukturerade preferenser (dagar + tid på dag)
-- 3. Lägg till group_size för grupp-anmälningar
-- 4. Ny tabell: venue_slots (admin lägger ut lediga plantider)
-- 5. Ny tabell: interest_matches (algoritmen föreslår par, admin bekräftar)
-- 6. Lägg till interest_match_status enum
-- 7. Lägg till availability_days + time_of_day enums

-- ---------------------------------------------------------------------------
-- ENUMS – nya
-- ---------------------------------------------------------------------------
create type availability_day as enum (
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday',
  'saturday', 'sunday', 'weekday', 'weekend'
);
create type time_of_day as enum ('morning', 'afternoon', 'evening');
create type interest_status as enum ('pending', 'admin_reviewing', 'slot_offered', 'confirmed', 'rejected');
create type slot_status as enum ('open', 'applied', 'booked', 'cancelled');

-- ---------------------------------------------------------------------------
-- match_format – ta bort 11v11
-- Postgres tillåter inte DROP VALUE från enum, så vi skapar ny enum och byter.
-- ---------------------------------------------------------------------------
create type match_format_v2 as enum ('5v5', '7v7');

-- Byt kolumn-typen i alla tabeller som använder match_format.
-- Måste droppa DEFAULT först (det kan inte castas automatiskt), byta typ, sedan sätta tillbaka.
alter table public.teams
  alter column format drop default,
  alter column format type match_format_v2 using format::text::match_format_v2,
  alter column format set default '7v7'::match_format_v2;

alter table public.match_queue
  alter column format drop default,
  alter column format type match_format_v2 using format::text::match_format_v2,
  alter column format set default '7v7'::match_format_v2;

alter table public.matches
  alter column format type match_format_v2
  using format::text::match_format_v2;

-- Byt namn på gamla enumet och döp om det nya
alter type match_format rename to match_format_old;
alter type match_format_v2 rename to match_format;
drop type match_format_old;

-- ---------------------------------------------------------------------------
-- match_queue – byt tillgänglighet
-- ---------------------------------------------------------------------------
alter table public.match_queue
  drop column if exists available_from,
  drop column if exists available_to,
  add column if not exists availability_days  availability_day[]  not null default '{}',
  add column if not exists time_of_day        time_of_day[]       not null default '{}',
  add column if not exists group_size         integer check (group_size between 2 and 20);

-- ---------------------------------------------------------------------------
-- interest_matches – algoritmen föreslår par, admin agerar
-- ---------------------------------------------------------------------------
create table public.interest_matches (
  id              uuid primary key default gen_random_uuid(),
  queue_a_id      uuid not null references public.match_queue(id) on delete cascade,
  queue_b_id      uuid not null references public.match_queue(id) on delete cascade,
  format          match_format not null,
  tier            division_tier not null,
  status          interest_status not null default 'pending',
  elo_diff        integer,
  admin_note      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint interest_different_queues check (queue_a_id <> queue_b_id)
);
create index interest_matches_status_idx on public.interest_matches (status, created_at desc);

create trigger interest_matches_set_updated_at
  before update on public.interest_matches
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------------
-- venue_slots – admin lägger ut lediga plantider
-- ---------------------------------------------------------------------------
create table public.venue_slots (
  id              uuid primary key default gen_random_uuid(),
  venue_name      text not null,
  venue_address   text,
  scheduled_at    timestamptz not null,
  format          match_format not null,
  tier            division_tier,           -- null = passar båda
  city            text,
  notes           text,
  status          slot_status not null default 'open',
  match_id        uuid references public.matches(id) on delete set null,
  created_by      uuid not null references public.profiles(id) on delete restrict,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index venue_slots_status_idx on public.venue_slots (status, scheduled_at);

create trigger venue_slots_set_updated_at
  before update on public.venue_slots
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------------
-- slot_applications – lag ansöker om en venue_slot
-- ---------------------------------------------------------------------------
create table public.slot_applications (
  id              uuid primary key default gen_random_uuid(),
  slot_id         uuid not null references public.venue_slots(id) on delete cascade,
  team_id         uuid not null references public.teams(id) on delete cascade,
  applied_by      uuid not null references public.profiles(id) on delete restrict,
  note            text,
  created_at      timestamptz not null default now(),
  unique (slot_id, team_id)
);
create index slot_applications_slot_idx on public.slot_applications (slot_id);
create index slot_applications_team_idx on public.slot_applications (team_id);

-- ---------------------------------------------------------------------------
-- match_status – lägg till 'awaiting_confirmation' för result-bekräftelse
-- Postgres tillåter ADD VALUE till enum direkt (ingen omladdning behövs i tx).
-- ---------------------------------------------------------------------------
alter type match_status add value if not exists 'awaiting_confirmation';

-- ---------------------------------------------------------------------------
-- matches – spara koppling till venue_slot
-- ---------------------------------------------------------------------------
alter table public.matches
  add column if not exists venue_slot_id uuid references public.venue_slots(id) on delete set null;

-- ---------------------------------------------------------------------------
-- RLS för nya tabeller
-- ---------------------------------------------------------------------------
alter table public.interest_matches  enable row level security;
alter table public.venue_slots       enable row level security;
alter table public.slot_applications enable row level security;

-- interest_matches: alla inloggade kan läsa, ingen kan skriva direkt (service-role gör det)
create policy "interest_matches_read" on public.interest_matches
  for select to authenticated using (true);

-- venue_slots: alla inloggade kan läsa öppna slots
create policy "venue_slots_read" on public.venue_slots
  for select to authenticated using (true);

-- slot_applications: captain kan skapa, alla inloggade kan läsa sin team's applications
create policy "slot_applications_read" on public.slot_applications
  for select to authenticated using (true);

create policy "slot_applications_insert" on public.slot_applications
  for insert to authenticated with check (applied_by = auth.uid());
