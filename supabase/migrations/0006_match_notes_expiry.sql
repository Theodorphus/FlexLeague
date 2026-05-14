-- FlexLeague v6
-- 1. match_notes kolumn på matches (captain-notering efter match)
-- 2. Auto-expiry trigger: kö-poster äldre än 14 dagar → 'expired'

-- ---------------------------------------------------------------------------
-- Match-notering
-- ---------------------------------------------------------------------------
alter table public.matches
  add column if not exists home_note text,
  add column if not exists away_note text;

-- ---------------------------------------------------------------------------
-- Auto-expiry: PostgreSQL kan inte köra cron, men vi kan ha en funktion
-- som kallas vid varje matchmaking-körning för att städa upp.
-- Körs från server-koden via runMatchmakingAction.
-- ---------------------------------------------------------------------------
create or replace function public.expire_stale_queue_entries()
returns integer language plpgsql security definer set search_path = public as $$
declare
  expired_count integer;
begin
  update public.match_queue
  set status = 'expired'
  where status = 'waiting'
    and created_at < now() - interval '14 days';

  get diagnostics expired_count = row_count;
  return expired_count;
end $$;
