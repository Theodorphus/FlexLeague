import { z } from "zod";

export const matchFormatSchema = z.enum(["5v5", "7v7", "11v11"]);
export const divisionTierSchema = z.enum(["casual", "ranked"]);
export const playerPositionSchema = z.enum([
  "goalkeeper",
  "defender",
  "midfielder",
  "forward",
  "any",
]);

export const signUpSchema = z.object({
  email: z.string().email("Ogiltig e-postadress"),
  password: z.string().min(8, "Minst 8 tecken"),
  displayName: z.string().min(2).max(60),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const profileUpdateSchema = z.object({
  username: z.string().min(3).max(24).regex(/^[a-z0-9_]+$/i, "Endast bokstäver, siffror och _"),
  displayName: z.string().min(2).max(60),
  city: z.string().max(80).optional().or(z.literal("")),
  position: playerPositionSchema,
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const createTeamSchema = z.object({
  name: z.string().min(2).max(40),
  city: z.string().max(80).optional().or(z.literal("")),
  format: matchFormatSchema,
  isOpen: z.boolean().default(true),
});
export type CreateTeamInput = z.infer<typeof createTeamSchema>;

export const joinQueueSchema = z
  .object({
    kind: z.enum(["solo", "group", "team"]),
    teamId: z.string().uuid().optional(),
    format: matchFormatSchema,
    tier: divisionTierSchema,
    // Accepterar både ISO med Z och datetime-local ("2026-05-11T15:30").
    availableFrom: z.string().min(10).optional(),
    availableTo: z.string().min(10).optional(),
    preferredCity: z.string().max(80).optional().or(z.literal("")),
  })
  .refine((v) => v.kind !== "team" || !!v.teamId, {
    message: "teamId krävs när kind = 'team'",
    path: ["teamId"],
  })
  .refine(
    (v) =>
      !v.availableFrom ||
      !v.availableTo ||
      new Date(v.availableFrom) < new Date(v.availableTo),
    { message: "availableFrom måste vara före availableTo", path: ["availableTo"] }
  );
export type JoinQueueInput = z.infer<typeof joinQueueSchema>;

export const reportResultSchema = z
  .object({
    matchId: z.string().uuid(),
    homeScore: z.number().int().min(0).max(99),
    awayScore: z.number().int().min(0).max(99),
  });
export type ReportResultInput = z.infer<typeof reportResultSchema>;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}
