import { NextRequest, NextResponse } from "next/server";
import { handleStripeWebhook } from "@/actions/tickets";

export async function POST(req: NextRequest) {
  const body      = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";

  try {
    await handleStripeWebhook(body, signature);
    return NextResponse.json({ received: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
