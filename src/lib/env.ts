import { z } from "zod";

const serverSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL:    z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY:   z.string().min(20).optional(),
  DATABASE_URL:                z.string().url().optional(),
  NEXT_PUBLIC_SITE_URL:        z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ADMIN_EMAIL:     z.string().email().default("theodorphus@gmail.com"),
  STRIPE_SECRET_KEY:           z.string().startsWith("sk_").optional(),
  STRIPE_WEBHOOK_SECRET:       z.string().startsWith("whsec_").optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().startsWith("pk_").optional(),
});

const clientSchema = serverSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL:     true,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: true,
  NEXT_PUBLIC_SITE_URL:         true,
  NEXT_PUBLIC_ADMIN_EMAIL:      true,
});

export const env = serverSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL:      process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY:     process.env.SUPABASE_SERVICE_ROLE_KEY,
  DATABASE_URL:                  process.env.DATABASE_URL,
  NEXT_PUBLIC_SITE_URL:          process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_ADMIN_EMAIL:       process.env.NEXT_PUBLIC_ADMIN_EMAIL,
  STRIPE_SECRET_KEY:             process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET:         process.env.STRIPE_WEBHOOK_SECRET,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
});

export const publicEnv = clientSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL:      process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL:          process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_ADMIN_EMAIL:       process.env.NEXT_PUBLIC_ADMIN_EMAIL,
});

export const ADMIN_EMAIL = env.NEXT_PUBLIC_ADMIN_EMAIL;
