-- 0008_tickets_proposals.sql
-- Ticket balance on profiles + match proposals system

-- Add ticket balance to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ticket_balance integer NOT NULL DEFAULT 0;

-- Enum for proposal status
DO $$ BEGIN
  CREATE TYPE proposal_status AS ENUM ('open', 'confirmed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Enum for RSVP status
DO $$ BEGIN
  CREATE TYPE rsvp_status AS ENUM ('accepted', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Enum for ticket transaction type
DO $$ BEGIN
  CREATE TYPE ticket_tx_type AS ENUM ('purchase_stripe', 'purchase_manual', 'match_debit', 'refund');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Match proposals (admin creates these, players accept)
CREATE TABLE IF NOT EXISTS match_proposals (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title           text NOT NULL,
  venue           text,
  scheduled_at    timestamptz NOT NULL,
  slots_total     integer NOT NULL DEFAULT 18,
  slots_filled    integer NOT NULL DEFAULT 0,
  price_per_slot  integer NOT NULL DEFAULT 30,
  status          proposal_status NOT NULL DEFAULT 'open',
  created_by      uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- RSVPs: a player accepts a proposal and claims 1-N slots
CREATE TABLE IF NOT EXISTS proposal_rsvps (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES match_proposals(id) ON DELETE CASCADE,
  profile_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slots       integer NOT NULL DEFAULT 1 CHECK (slots >= 1 AND slots <= 5),
  status      rsvp_status NOT NULL DEFAULT 'accepted',
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (proposal_id, profile_id)
);

-- Ticket transaction ledger (audit trail)
CREATE TABLE IF NOT EXISTS ticket_transactions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id      uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount          integer NOT NULL,           -- positive = credit, negative = debit
  type            ticket_tx_type NOT NULL,
  stripe_session_id text,                     -- set for purchase_stripe
  proposal_id     uuid REFERENCES match_proposals(id) ON DELETE SET NULL,
  note            text,                       -- admin note for manual transactions
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS match_proposals_status_idx ON match_proposals(status, scheduled_at);
CREATE INDEX IF NOT EXISTS proposal_rsvps_proposal_idx ON proposal_rsvps(proposal_id);
CREATE INDEX IF NOT EXISTS proposal_rsvps_profile_idx ON proposal_rsvps(profile_id);
CREATE INDEX IF NOT EXISTS ticket_transactions_profile_idx ON ticket_transactions(profile_id, created_at);

-- RLS
ALTER TABLE match_proposals     ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_rsvps      ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_transactions ENABLE ROW LEVEL SECURITY;

-- match_proposals: everyone can read open proposals, only service-role can write
CREATE POLICY "proposals_select_all" ON match_proposals FOR SELECT USING (true);

-- proposal_rsvps: users can read all rsvps for a proposal, manage their own
CREATE POLICY "rsvps_select_all"    ON proposal_rsvps FOR SELECT USING (true);
CREATE POLICY "rsvps_insert_own"    ON proposal_rsvps FOR INSERT WITH CHECK (profile_id = auth.uid());
CREATE POLICY "rsvps_update_own"    ON proposal_rsvps FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "rsvps_delete_own"    ON proposal_rsvps FOR DELETE USING (profile_id = auth.uid());

-- ticket_transactions: users can only read their own
CREATE POLICY "ticket_tx_select_own" ON ticket_transactions FOR SELECT USING (profile_id = auth.uid());

-- Function to auto-update slots_filled on rsvp insert/delete/update
CREATE OR REPLACE FUNCTION update_proposal_slots_filled()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE match_proposals
  SET slots_filled = (
    SELECT COALESCE(SUM(slots), 0)
    FROM proposal_rsvps
    WHERE proposal_id = COALESCE(NEW.proposal_id, OLD.proposal_id)
      AND status = 'accepted'
  ),
  updated_at = now()
  WHERE id = COALESCE(NEW.proposal_id, OLD.proposal_id);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_update_slots_filled
AFTER INSERT OR UPDATE OR DELETE ON proposal_rsvps
FOR EACH ROW EXECUTE FUNCTION update_proposal_slots_filled();
