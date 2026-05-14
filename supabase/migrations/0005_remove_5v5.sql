-- Ta bort 5v5 från match_format enum.
-- Postgres kan inte DROP VALUE direkt; vi byter till en ny enum och döper om.

create type match_format_7only as enum ('7v7');

alter table public.teams
  alter column format drop default,
  alter column format type match_format_7only using format::text::match_format_7only,
  alter column format set default '7v7'::match_format_7only;

alter table public.match_queue
  alter column format drop default,
  alter column format type match_format_7only using format::text::match_format_7only,
  alter column format set default '7v7'::match_format_7only;

alter table public.matches
  alter column format type match_format_7only
  using format::text::match_format_7only;

alter table public.interest_matches
  alter column format type match_format_7only
  using format::text::match_format_7only;

alter table public.venue_slots
  alter column format drop default,
  alter column format type match_format_7only using format::text::match_format_7only;

alter type match_format rename to match_format_old;
alter type match_format_7only rename to match_format;
drop type match_format_old;
