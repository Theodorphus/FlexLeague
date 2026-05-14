-- FlexLeague v3: lagfärger
-- När en match skapas tilldelas lagen varsin färg (hemma/borta).
-- Används för att visa vilket klädesplagg lagen förväntas ha på sig.

create type team_color as enum (
  'white', 'black', 'red', 'blue', 'yellow', 'green', 'orange', 'purple', 'bib'
);

-- Tilldela hemma/borta-färg per match
alter table public.matches
  add column if not exists home_color team_color,
  add column if not exists away_color team_color;

-- Standardtilldelning: hemma = vit, borta = svart
-- (admin kan ändra per match vid behov)
update public.matches
  set home_color = 'white', away_color = 'black'
  where home_color is null and away_color is null;
