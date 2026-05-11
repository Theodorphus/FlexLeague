# FlexLeague

Modern, flexibel motionsfotboll. Spelare och lag ställer sig i kö när de
kan spela; systemet parar ihop jämna motståndare via ELO-rating och bokar
in matcher automatiskt.

## Stack

- **Next.js 14** (App Router, Server Components, Server Actions)
- **TypeScript** strict
- **Tailwind CSS** + handrullade shadcn-stil komponenter
- **Supabase** — Auth, Postgres, RLS, Realtime
- **Drizzle ORM** för typsäkra server-queries (SQL är källan, Drizzle speglar)
- **Zod** för all inputvalidering
- **Stripe** (lämnat utanför MVP — schemat förbereder för det)

## Kom igång lokalt

### 1. Skapa Supabase-projekt

1. Gå till https://supabase.com och skapa ett projekt (gärna `eu-north-1`).
2. Kopiera Project URL och `anon` + `service_role` nycklar.
3. Hämta connection string under **Database → Connection string → URI**.
   Använd **Transaction pooler** (port 6543) för serverless.

### 2. Konfigurera env

```powershell
Copy-Item .env.example .env.local
# Fyll i värdena i .env.local
```

### 3. Kör migrationerna

I Supabase Studio → SQL Editor, kör i ordning:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_rls.sql`

(Eller installera Supabase CLI och kör `supabase db push`.)

### 4. Installera & starta

```powershell
npm install
npm run dev
```

Öppna http://localhost:3000.

### 5. Auth-konfiguration

I Supabase Dashboard → **Authentication → URL Configuration**:

- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

Stäng eventuellt av "Confirm email" i Auth → Providers → Email under utveckling
om du vill kunna logga in direkt.

## Projektstruktur

```
src/
├── app/
│   ├── (auth)/login, signup        – publika auth-flöden
│   ├── (app)/dashboard, teams,     – inloggat
│   │         queue, matches
│   ├── auth/callback/route.ts      – Supabase OAuth exchange
│   ├── layout.tsx, page.tsx        – root + landing
│   └── globals.css
├── actions/                        – Server Actions (all mutation går genom dessa)
│   ├── auth.ts        – signUp / signIn / signOut
│   ├── teams.ts       – createTeam / join / leave
│   ├── queue.ts       – joinQueue / leaveQueue
│   ├── matchmaking.ts – runMatchmaking (service-role)
│   └── results.ts     – reportResult + ELO-uppdatering
├── components/
│   ├── ui/            – Button, Card, Input, Label, Badge, Select
│   └── submit-button.tsx – useFormStatus-wrappad
├── lib/
│   ├── supabase/      – server, client, middleware, admin (service-role)
│   ├── db/            – Drizzle schema + klient
│   ├── elo.ts         – ELO-algoritm (ren funktion, testbar)
│   ├── matchmaking.ts – paring av "ready" lag (ranked vs casual)
│   ├── validation.ts  – Zod-scheman + slugify
│   ├── env.ts         – validerad env
│   └── utils.ts       – cn(), formatDateTime()
├── middleware.ts      – Supabase session refresh
supabase/migrations/   – SQL är källan för schemat
```

## Datamodell (översikt)

- **profiles** — 1:1 med `auth.users`. ELO + räkneverk här.
- **teams** + **team_members** — captain/member roller. Captain skapas automatiskt vid teamskapande (trigger).
- **match_queue** — varje "ready"-signal är en rad. `kind`=solo/group/team.
- **matches** — paret efter matchmaking. Status: pending → scheduled → played.
- **elo_history** — audit-trail. Varje rad = en spelares ELO-förändring för en match.

RLS är på överallt. Klienten kan:
- Läsa allt som inloggad.
- Skriva sina egna rader (profile, queue, team-skapande).
- Captain kan uppdatera sitt lag och rapportera matchresultat.

Service-role används bara server-side för:
- Skapa matcher från queue-par.
- Uppdatera ELO + `elo_history` efter rapporterat resultat.

## ELO i korthet

- Startvärde: 1200
- K-faktor: 40 (< 10 matcher), 20 (10-29), 15 (≥ 30)
- Lagets rating = snitt av spelarnas ELO
- Endast `tier='ranked'` matcher uppdaterar ELO

Se `src/lib/elo.ts`.

## Matchmaking i korthet

Triggas manuellt från `/queue` (eller senare en cron). För varje
(format, tier)-bucket:

- **Ranked**: sortera på lag-ELO, para grannar med max 200 ELO-diff.
- **Casual**: FIFO på `createdAt`.

Krav: tidsfönstren måste överlappa, ev. samma preferred city, inte samma lag.

Se `src/lib/matchmaking.ts`.

## Skript

```
npm run dev          # dev-server
npm run build        # produktionsbygge
npm run start        # serva byggd app
npm run typecheck    # tsc --noEmit
npm run lint         # next lint
npm run db:generate  # Drizzle migrations från schema.ts (alternativ till handskriven SQL)
```

## Roadmap (post-MVP)

1. **Solo/group → lag**: algoritm som fyller på spelare i ad-hoc-lag (vi har
   tabellstöd via `match_queue.kind`, men ingen logik ännu).
2. **Planbokning**: integration mot Göteborgs Stads bokningssystem (manuell
   input i början, API-koppling senare). Tabell `venues` + `bookings`.
3. **Divisioner & säsonger**: tabeller `seasons`, `divisions`. Uppflyttning
   automatiseras vid säsongsslut baserat på ELO-percentil.
4. **Fair play & disputes**: rating per spelare efter match, dispute-flow
   som flippar `matches.status` till `disputed` och frystar ELO-uppdateringen.
5. **Domarregister + community refs**: tabell `referees` + incitamentslogik
   (gratis medlemskap efter N matcher).
6. **Betalningar**: Stripe Checkout för medlemskap + matchavgifter, webhook
   som uppdaterar `members.paid_until`.
7. **Realtime**: Supabase Realtime på `match_queue` så kön uppdateras live.
8. **Mobilapp**: samma backend, Expo + delade `lib/` typer.

## Förslag på förbättringar (tekniska)

- **pg_cron** för automatisk matchmaking var 5:e minut istället för manuell knapp.
- **Edge Function** (Supabase Functions) för matchmaking-jobbet — bättre än
  en Next.js Server Action när vi vill köra schemalagt.
- **`postgres_changes` Realtime**-kanal på `match_queue` så UI uppdateras
  utan refresh när någon ställer sig i kö.
- **Drizzle migrations** istället för handskriven SQL när schemat stabiliserats.
- **Sentry/Better Stack** för error tracking innan första riktiga säsongen.
- **PostHog** för product analytics — vad gör spelare i appen efter signup?
