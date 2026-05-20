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

export const playerPosition  = pgEnum("player_position",  ["goalkeeper", "defender", "midfielder", "forward", "any"]);
export const teamRole        = pgEnum("team_role",        ["captain", "member"]);
export const queueKind       = pgEnum("queue_kind",       ["solo", "group", "team"]);
export const queueStatus     = pgEnum("queue_status",     ["waiting", "matched", "cancelled", "expired"]);
export const matchStatus     = pgEnum("match_status",     ["pending", "scheduled", "awaiting_confirmation", "played", "cancelled", "disputed"]);
export const matchFormat     = pgEnum("match_format",     ["7v7"]);
export const divisionTier    = pgEnum("division_tier",    ["casual", "ranked"]);
export const availabilityDay = pgEnum("availability_day", ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "weekday", "weekend"]);
export const timeOfDay       = pgEnum("time_of_day",      ["morning", "afternoon", "evening"]);
export const interestStatus  = pgEnum("interest_status",  ["pending", "admin_reviewing", "slot_offered", "confirmed", "rejected"]);
export const slotStatus      = pgEnum("slot_status",      ["open", "applied", "booked", "cancelled"]);
export const teamColor       = pgEnum("team_color",       ["white", "black", "red", "blue", "yellow", "green", "orange", "purple", "bib"]);
export const bibSide         = pgEnum("bib_side",         ["home", "away", "both"]);
export const inviteStatus    = pgEnum("invite_status",    ["pending", "accepted", "declined", "expired"]);
export const proposalStatus  = pgEnum("proposal_status",  ["open", "confirmed", "cancelled"]);
export const rsvpStatus      = pgEnum("rsvp_status",      ["accepted", "declined"]);
export const ticketTxType    = pgEnum("ticket_tx_type",   ["purchase_stripe", "purchase_manual", "match_debit", "refund"]);

export const profiles = pgTable(
  "profiles",
  {
    id:            uuid("id").primaryKey(),
    username:      text("username").notNull().unique(),
    displayName:   text("display_name").notNull(),
    city:          text("city"),
    position:      playerPosition("position").notNull().default("any"),
    elo:           integer("elo").notNull().default(1200),
    matchesPlayed: integer("matches_played").notNull().default(0),
    wins:          integer("wins").notNull().default(0),
    draws:         integer("draws").notNull().default(0),
    losses:        integer("losses").notNull().default(0),
    ticketBalance: integer("ticket_balance").notNull().default(0),
    createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt:     timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ eloIdx: index("profiles_elo_idx").on(t.elo) })
);

export const teams = pgTable(
  "teams",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    name:      text("name").notNull().unique(),
    slug:      text("slug").notNull().unique(),
    city:      text("city"),
    createdBy: uuid("created_by").notNull().references(() => profiles.id, { onDelete: "restrict" }),
    format:    matchFormat("format").notNull().default("7v7"),
    isOpen:       boolean("is_open").notNull().default(true),
    primaryColor: teamColor("primary_color").default("white"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ createdByIdx: index("teams_created_by_idx").on(t.createdBy) })
);

export const teamMembers = pgTable(
  "team_members",
  {
    teamId:    uuid("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    role:      teamRole("role").notNull().default("member"),
    joinedAt:  timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    pk:         primaryKey({ columns: [t.teamId, t.profileId] }),
    profileIdx: index("team_members_profile_idx").on(t.profileId),
  })
);

export const matches = pgTable(
  "matches",
  {
    id:           uuid("id").primaryKey().defaultRandom(),
    homeTeamId:   uuid("home_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
    awayTeamId:   uuid("away_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
    format:       matchFormat("format").notNull(),
    tier:         divisionTier("tier").notNull(),
    scheduledAt:  timestamp("scheduled_at", { withTimezone: true }),
    venue:        text("venue"),
    venueSlotId:  uuid("venue_slot_id"),
    homeColor:    teamColor("home_color"),
    awayColor:    teamColor("away_color"),
    bibRequest:   bibSide("bib_request"),
    status:       matchStatus("status").notNull().default("pending"),
    homeScore:    integer("home_score"),
    awayScore:    integer("away_score"),
    reportedBy:   uuid("reported_by").references(() => profiles.id, { onDelete: "set null" }),
    confirmedBy:  uuid("confirmed_by").references(() => profiles.id, { onDelete: "set null" }),
    playedAt:     timestamp("played_at", { withTimezone: true }),
    createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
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
    id:               uuid("id").primaryKey().defaultRandom(),
    kind:             queueKind("kind").notNull(),
    teamId:           uuid("team_id").references(() => teams.id, { onDelete: "cascade" }),
    createdBy:        uuid("created_by").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    format:           matchFormat("format").notNull().default("7v7"),
    tier:             divisionTier("tier").notNull().default("casual"),
    availabilityDays: text("availability_days").array().notNull().default([]),
    timeOfDay:        text("time_of_day").array().notNull().default([]),
    groupSize:        integer("group_size"),
    preferredCity:    text("preferred_city"),
    status:           queueStatus("status").notNull().default("waiting"),
    matchedInto:      uuid("matched_into").references(() => matches.id, { onDelete: "set null" }),
    createdAt:        timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt:        timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("match_queue_status_idx").on(t.status, t.tier, t.format),
    teamIdx:   index("match_queue_team_idx").on(t.teamId),
  })
);

export const interestMatches = pgTable(
  "interest_matches",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    queueAId:  uuid("queue_a_id").notNull().references(() => matchQueue.id, { onDelete: "cascade" }),
    queueBId:  uuid("queue_b_id").notNull().references(() => matchQueue.id, { onDelete: "cascade" }),
    format:    matchFormat("format").notNull(),
    tier:      divisionTier("tier").notNull(),
    status:    interestStatus("status").notNull().default("pending"),
    eloDiff:   integer("elo_diff"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ statusIdx: index("interest_matches_status_idx").on(t.status, t.createdAt) })
);

export const venueSlots = pgTable(
  "venue_slots",
  {
    id:           uuid("id").primaryKey().defaultRandom(),
    venueName:    text("venue_name").notNull(),
    venueAddress: text("venue_address"),
    scheduledAt:  timestamp("scheduled_at", { withTimezone: true }).notNull(),
    format:       matchFormat("format").notNull(),
    tier:         divisionTier("tier"),
    city:         text("city"),
    notes:        text("notes"),
    status:       slotStatus("status").notNull().default("open"),
    matchId:      uuid("match_id").references(() => matches.id, { onDelete: "set null" }),
    createdBy:    uuid("created_by").notNull().references(() => profiles.id, { onDelete: "restrict" }),
    createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ statusIdx: index("venue_slots_status_idx").on(t.status, t.scheduledAt) })
);

export const slotApplications = pgTable(
  "slot_applications",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    slotId:    uuid("slot_id").notNull().references(() => venueSlots.id, { onDelete: "cascade" }),
    teamId:    uuid("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    appliedBy: uuid("applied_by").notNull().references(() => profiles.id, { onDelete: "restrict" }),
    note:      text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniq:    unique("slot_applications_slot_team_unique").on(t.slotId, t.teamId),
    slotIdx: index("slot_applications_slot_idx").on(t.slotId),
    teamIdx: index("slot_applications_team_idx").on(t.teamId),
  })
);

export const teamInvites = pgTable(
  "team_invites",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    queueId:   uuid("queue_id").notNull().references(() => matchQueue.id, { onDelete: "cascade" }),
    invitedBy: uuid("invited_by").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    inviteeId: uuid("invitee_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    status:    inviteStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => ({
    uniq:       unique("team_invites_queue_invitee_unique").on(t.queueId, t.inviteeId),
    inviteeIdx: index("team_invites_invitee_idx").on(t.inviteeId, t.status),
    queueIdx:   index("team_invites_queue_idx").on(t.queueId),
  })
);

export const eloHistory = pgTable(
  "elo_history",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    matchId:   uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    eloBefore: integer("elo_before").notNull(),
    eloAfter:  integer("elo_after").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniq:       unique("elo_history_profile_match_unique").on(t.profileId, t.matchId),
    profileIdx: index("elo_history_profile_idx").on(t.profileId, t.createdAt),
  })
);

export const matchProposals = pgTable(
  "match_proposals",
  {
    id:            uuid("id").primaryKey().defaultRandom(),
    title:         text("title").notNull(),
    venue:         text("venue"),
    scheduledAt:   timestamp("scheduled_at", { withTimezone: true }).notNull(),
    slotsTotal:    integer("slots_total").notNull().default(18),
    slotsFilled:   integer("slots_filled").notNull().default(0),
    pricePerSlot:  integer("price_per_slot").notNull().default(30),
    status:        proposalStatus("status").notNull().default("open"),
    createdBy:     uuid("created_by").notNull().references(() => profiles.id, { onDelete: "restrict" }),
    createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt:     timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ statusIdx: index("match_proposals_status_idx").on(t.status, t.scheduledAt) })
);

export const proposalRsvps = pgTable(
  "proposal_rsvps",
  {
    id:         uuid("id").primaryKey().defaultRandom(),
    proposalId: uuid("proposal_id").notNull().references(() => matchProposals.id, { onDelete: "cascade" }),
    profileId:  uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    slots:      integer("slots").notNull().default(1),
    status:     rsvpStatus("status").notNull().default("accepted"),
    createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniq:        unique("proposal_rsvps_proposal_profile_unique").on(t.proposalId, t.profileId),
    proposalIdx: index("proposal_rsvps_proposal_idx").on(t.proposalId),
    profileIdx:  index("proposal_rsvps_profile_idx").on(t.profileId),
  })
);

export const ticketTransactions = pgTable(
  "ticket_transactions",
  {
    id:              uuid("id").primaryKey().defaultRandom(),
    profileId:       uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    amount:          integer("amount").notNull(),
    type:            ticketTxType("type").notNull(),
    stripeSessionId: text("stripe_session_id"),
    proposalId:      uuid("proposal_id").references(() => matchProposals.id, { onDelete: "set null" }),
    note:            text("note"),
    createdAt:       timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ profileIdx: index("ticket_transactions_profile_idx").on(t.profileId, t.createdAt) })
);

export type Profile          = typeof profiles.$inferSelect;
export type Team             = typeof teams.$inferSelect;
export type TeamMember       = typeof teamMembers.$inferSelect;
export type Match            = typeof matches.$inferSelect;
export type MatchQueue       = typeof matchQueue.$inferSelect;
export type InterestMatch    = typeof interestMatches.$inferSelect;
export type VenueSlot        = typeof venueSlots.$inferSelect;
export type SlotApplication  = typeof slotApplications.$inferSelect;
export type TeamInvite       = typeof teamInvites.$inferSelect;
export type EloHistory           = typeof eloHistory.$inferSelect;
export type MatchProposal        = typeof matchProposals.$inferSelect;
export type ProposalRsvp         = typeof proposalRsvps.$inferSelect;
export type TicketTransaction    = typeof ticketTransactions.$inferSelect;
