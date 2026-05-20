import Stripe from "stripe";
import { env } from "./env";

export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2026-04-22.dahlia" })
  : null;

export const TICKET_PACKS = [
  { id: "1",  quantity: 1,  price: 30,  label: "1 biljett – 30 kr" },
  { id: "3",  quantity: 3,  price: 90,  label: "3 biljetter – 90 kr" },
  { id: "5",  quantity: 5,  price: 150, label: "5 biljetter – 150 kr" },
] as const;
