"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { db } from "@/lib/db/client";
import {
  profiles,
  ticketTransactions,
  matchProposals,
  proposalRsvps,
} from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { stripe, TICKET_PACKS } from "@/lib/stripe";
import { env } from "@/lib/env";
import { ADMIN_EMAIL } from "@/lib/env";
import type { ActionState } from "./auth";

// ─── helpers ─────────────────────────────────────────────────────────────────

async function requireUser() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return user;
}

async function requireAdmin() {
  const user = await requireUser();
  if (!user || user.email !== ADMIN_EMAIL) return null;
  return user;
}

// ─── Stripe checkout ─────────────────────────────────────────────────────────

export async function createStripeCheckoutAction(packId: string): Promise<ActionState> {
  if (!stripe) return { error: "Stripe är inte konfigurerat" };

  const user = await requireUser();
  if (!user) return { error: "Inte inloggad" };

  const pack = TICKET_PACKS.find((p) => p.id === packId);
  if (!pack) return { error: "Ogiltigt paket" };

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "sek",
          unit_amount: pack.price * 100,
          product_data: {
            name: pack.label,
            description: `${pack.quantity} matchbiljett${pack.quantity > 1 ? "er" : ""} för FlexLeague`,
          },
        },
      },
    ],
    metadata: {
      userId:   user.id,
      quantity: String(pack.quantity),
    },
    success_url: `${env.NEXT_PUBLIC_SITE_URL}/tickets?success=1`,
    cancel_url:  `${env.NEXT_PUBLIC_SITE_URL}/tickets?cancelled=1`,
  });

  redirect(session.url!);
}

// ─── Stripe webhook handler (called from route handler, not form action) ──────

export async function handleStripeWebhook(body: string, signature: string): Promise<void> {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) return;

  const event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as import("stripe").Stripe.Checkout.Session;
    const userId   = session.metadata?.userId;
    const quantity = parseInt(session.metadata?.quantity ?? "0", 10);

    if (!userId || !quantity) return;

    await db.transaction(async (tx) => {
      await tx
        .update(profiles)
        .set({ ticketBalance: sql`ticket_balance + ${quantity}` })
        .where(eq(profiles.id, userId));

      await tx.insert(ticketTransactions).values({
        profileId:       userId,
        amount:          quantity,
        type:            "purchase_stripe",
        stripeSessionId: session.id,
        note:            `Stripe checkout – ${quantity} biljett${quantity > 1 ? "er" : ""}`,
      });
    });
  }
}

// ─── Admin: manuell påfyllning (Swish) ───────────────────────────────────────

export async function adminAddTicketsAction(
  targetUserId: string,
  quantity: number,
  note: string,
): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Åtkomst nekad" };

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50)
    return { error: "Ogiltigt antal (1–50)" };

  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({ ticketBalance: sql`ticket_balance + ${quantity}` })
      .where(eq(profiles.id, targetUserId));

    await tx.insert(ticketTransactions).values({
      profileId: targetUserId,
      amount:    quantity,
      type:      "purchase_manual",
      note:      note || `Manuell påfyllning av admin`,
    });
  });

  revalidatePath("/admin");
  revalidatePath("/tickets");
  return { ok: true };
}

// ─── Admin: skapa matchförslag ────────────────────────────────────────────────

export async function createMatchProposalAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Åtkomst nekad" };

  const title       = (formData.get("title") as string)?.trim();
  const venue       = (formData.get("venue") as string)?.trim() || null;
  const scheduledAt = formData.get("scheduledAt") as string;
  const slotsTotal  = parseInt(formData.get("slotsTotal") as string, 10);

  if (!title)       return { error: "Titel krävs" };
  if (!scheduledAt) return { error: "Datum/tid krävs" };
  if (isNaN(slotsTotal) || slotsTotal < 2) return { error: "Ogiltigt antal platser" };

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("match_proposals").insert({
    title,
    venue,
    scheduled_at: scheduledAt,
    slots_total:  slotsTotal,
    created_by:   admin.id,
    status:       "open",
  });

  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath("/matches/proposals");
  return { ok: true };
}

export async function cancelMatchProposalAction(proposalId: string): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Åtkomst nekad" };

  const supabase = createSupabaseAdminClient();

  // Refundera alla som tackat ja
  const { data: rsvps } = await supabase
    .from("proposal_rsvps")
    .select("profile_id, slots")
    .eq("proposal_id", proposalId)
    .eq("status", "accepted");

  if (rsvps?.length) {
    await db.transaction(async (tx) => {
      for (const rsvp of rsvps) {
        await tx
          .update(profiles)
          .set({ ticketBalance: sql`ticket_balance + ${rsvp.slots}` })
          .where(eq(profiles.id, rsvp.profile_id));

        await tx.insert(ticketTransactions).values({
          profileId:  rsvp.profile_id,
          amount:     rsvp.slots,
          type:       "refund",
          proposalId: proposalId,
          note:       "Återbetalning – matchförslag inställt",
        });
      }
    });
  }

  const { error } = await supabase
    .from("match_proposals")
    .update({ status: "cancelled" })
    .eq("id", proposalId);

  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath("/matches/proposals");
  return { ok: true };
}

// ─── Spelare: tacka ja/nej till matchförslag ──────────────────────────────────

export async function rsvpProposalAction(
  proposalId: string,
  slots: number,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Inte inloggad" };

  if (!Number.isInteger(slots) || slots < 1 || slots > 5)
    return { error: "Välj 1–5 platser" };

  const supabase = createSupabaseServerClient();

  // Kolla att förslaget är öppet
  const { data: proposal } = await supabase
    .from("match_proposals")
    .select("id, status, slots_total, slots_filled")
    .eq("id", proposalId)
    .single();

  if (!proposal)              return { error: "Matchförslag hittades inte" };
  if (proposal.status !== "open") return { error: "Matchförslaget är inte längre öppet" };

  const available = proposal.slots_total - proposal.slots_filled;
  if (slots > available)      return { error: `Bara ${available} platser kvar` };

  // Kolla biljettsaldo
  const { data: profile } = await supabase
    .from("profiles")
    .select("ticket_balance")
    .eq("id", user.id)
    .single();

  if (!profile || profile.ticket_balance < slots)
    return { error: `Du har ${profile?.ticket_balance ?? 0} biljetter – räcker inte för ${slots} plats${slots > 1 ? "er" : ""}` };

  // Kolla om spelaren redan svarat
  const { data: existing } = await supabase
    .from("proposal_rsvps")
    .select("id")
    .eq("proposal_id", proposalId)
    .eq("profile_id", user.id)
    .single();

  if (existing) return { error: "Du har redan svarat på det här förslaget" };

  // Dra biljetter + skapa RSVP i transaktion
  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({ ticketBalance: sql`ticket_balance - ${slots}` })
      .where(eq(profiles.id, user.id));

    await tx.insert(ticketTransactions).values({
      profileId:  user.id,
      amount:     -slots,
      type:       "match_debit",
      proposalId: proposalId,
      note:       `Accept: ${slots} plats${slots > 1 ? "er" : ""}`,
    });

    await tx.insert(proposalRsvps).values({
      proposalId: proposalId,
      profileId:  user.id,
      slots,
      status:     "accepted",
    });
  });

  revalidatePath("/matches/proposals");
  revalidatePath(`/matches/proposals/${proposalId}`);
  return { ok: true };
}

export async function cancelRsvpAction(proposalId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Inte inloggad" };

  const supabase = createSupabaseServerClient();

  const { data: rsvp } = await supabase
    .from("proposal_rsvps")
    .select("id, slots")
    .eq("proposal_id", proposalId)
    .eq("profile_id", user.id)
    .single();

  if (!rsvp) return { error: "Du har inte tackat ja till detta förslag" };

  // Kolla att förslaget fortfarande är öppet
  const { data: proposal } = await supabase
    .from("match_proposals")
    .select("status")
    .eq("id", proposalId)
    .single();

  if (proposal?.status !== "open") return { error: "Kan inte ångra efter att matchen bekräftats" };

  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({ ticketBalance: sql`ticket_balance + ${rsvp.slots}` })
      .where(eq(profiles.id, user.id));

    await tx.insert(ticketTransactions).values({
      profileId:  user.id,
      amount:     rsvp.slots,
      type:       "refund",
      proposalId: proposalId,
      note:       "Ångrat RSVP",
    });

    await tx
      .delete(proposalRsvps)
      .where(eq(proposalRsvps.id, rsvp.id));
  });

  revalidatePath("/matches/proposals");
  revalidatePath(`/matches/proposals/${proposalId}`);
  return { ok: true };
}
