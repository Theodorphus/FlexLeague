/**
 * Drizzle-schema som speglar SQL-migrationerna i supabase/migrations/.
 * SQL är källan; detta är för typsäkra queries i server-koden.
 * Om du ändrar SQL: uppdatera även detta.
 */
import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  pgEnum,
  primaryKey,
  index,
  unique,
} from "drizzle-orm/pg-core";

export const playerPosition = pgEnum("player_position", [
  "goalkeeper",
  "defender",
  "midfielder",
  "forward",
  "any",
]);
export const teamRole    = pgEnum("team_role",    ["captain", "member"]);
export const queueKind   = pgEnum("queue_kind",   ["solo", "group", "team"]);
export const queueStatus = pgEnum("queue_status", ["waiting", "matched", "cancelled", "expired"]);
export const matchStatus = pgEnum("match_status", ["pending", "scheduled", "played", "cancelled", "disputed"]);
export const matchFormat = pgEnum("match_format", ["5v5", "7v7", "11v11"]);
export const divisionTier= pgEnum("division_tier",["casual", "ranked"]);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    username: text("username").notNull().unique(),
    displayName: text("display_name").notNull(),
    city: text("city"),
    position: playerPosition("position").notNull().default("any"),
    elo: integer("elo").notNull().default(1200),
    matchesPlayed: integer("matches_played").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    draws: integer("draws").notNull().default(0),
    losses: integer("losses").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ eloIdx: index("profiles_elo_idx").on(t.elo) })
);

export const teams = pgTable(
  "teams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    city: text("city"),
    createdBy: uuid("created_by").notNull().references(() => profiles.id, { onDelete: "restrict" }),
    format: matchFormat("format").notNull().default("7v7"),
    isOpen: boolean("is_open").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ createdByIdx: index("teams_created_by_idx").on(t.createdBy) })
);

export const teamMembers = pgTable(
  "team_members",
  {
    teamId: uuid("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    role: teamRole("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.teamId, t.profileId] }),
    profileIdx: index("team_members_profile_idx").on(t.profileId),
  })
);

export const matches = pgTable(
  "matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    homeTeamId: uuid("home_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
    awayTeamId: uuid("away_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
    format: matchFormat("format").notNull(),
    tier: divisionTier("tier").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    venue: text("venue"),
    status: matchStatus("status").notNull().default("pending"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    reportedBy: uuid("reported_by").references(() => profiles.id, { onDelete: "set null" }),
    confirmedBy: uuid("confirmed_by").references(() => profiles.id, { onDelete: "set null" }),
    playedAt: timestamp("played_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx:   index("matches_status_idx").on(t.status, t.scheduledAt),
    homeTeamIdx: index("matches_home_team_idx").on(t.homeTeamId),
    awayTeamIdx: index("matches_away_team_idx").on(t.awayTeamId),
  })
);

export const matchQueue = pgTable(
  "match_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: queueKind("kind").notNull(),
    teamId: uuid("team_id").references(() => teams.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    format: matchFormat("format").notNull().default("7v7"),
    tier: divisionTier("tier").notNull().default("casual"),
    availableFrom: timestamp("available_from", { withTimezone: true }),
    availableTo: timestamp("available_to", { withTimezone: true }),
    preferredCity: text("preferred_city"),
    status: queueStatus("status").notNull().default("waiting"),
    matchedInto: uuid("matched_into").references(() => matches.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("match_queue_status_idx").on(t.status, t.tier, t.format),
    teamIdx:   index("match_queue_team_idx").on(t.teamId),
  })
);

export const eloHistory = pgTable(
  "elo_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    eloBefore: integer("elo_before").notNull(),
    eloAfter: integer("elo_after").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniq: unique("elo_history_profile_match_unique").on(t.profileId, t.matchId),
    profileIdx: index("elo_history_profile_idx").on(t.profileId, t.createdAt),
  })
);

export type Profile      = typeof profiles.$inferSelect;
export type Team         = typeof teams.$inferSelect;
export type TeamMember   = typeof teamMembers.$inferSelect;
export type Match        = typeof matches.$inferSelect;
export type MatchQueue   = typeof matchQueue.$inferSelect;
export type EloHistory   = typeof eloHistory.$inferSelect;
