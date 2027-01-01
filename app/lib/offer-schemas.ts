import { z } from "zod";

export const currencySchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^[A-Z]{3}$/.test(value), "currency must be a 3-letter ISO 4217 code.");

export const feeScenarioSchema = z.object({
  scenario: z.string().trim().min(1).max(80),
  payer: z.enum(["homeowner", "vendor", "platform"]),
  type: z.enum(["flat", "percent"]),
  amount: z.number().int().nonnegative(),
});

export const feeConfigSchema = z.object({
  scenarios: z.array(feeScenarioSchema).min(1),
});

export const tierInputSchema = z.object({
  position: z.number().int().nonnegative(),
  minHouseholds: z.number().int().nonnegative(),
  maxHouseholds: z.number().int().nonnegative().nullable(),
  priceCents: z.number().int().nonnegative(),
  currency: currencySchema,
  priceUnit: z.string().trim().min(1).max(40),
  serviceLevel: z.string().trim().min(1).max(120),
  duration: z.string().trim().max(80).nullable().optional(),
  serviceModel: z.string().trim().max(80).nullable().optional(),
});

export const tierScheduleSchema = z.array(tierInputSchema).min(1);

export const offerFieldsSchema = z.object({
  categoryId: z.string().trim().min(1),
  vendorId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(4000),
  commitmentModes: z.enum(["soft", "hard", "both"]),
  contractTemplateId: z.string().trim().min(1),
  opensAt: z.string().trim().optional(),
  closesAt: z.string().trim().optional(),
  feeConfigJson: z.string().trim().min(2),
});

export const vendorRequestSchema = z.object({
  businessName: z.string().trim().min(1).max(160),
  services: z.string().trim().min(1).max(400),
  serviceArea: z.string().trim().min(1).max(160),
  contactEmail: z.string().trim().email(),
});

export const vendorInviteCreateSchema = z.object({
  contactEmail: z.string().trim().email(),
  services: z.string().trim().min(1).max(400),
  serviceArea: z.string().trim().min(1).max(160),
});

export const vendorInviteClaimSchema = z.object({
  businessName: z.string().trim().min(1).max(160),
});

export const vendorProfileSchema = z.object({
  businessName: z.string().trim().min(1).max(160),
  serviceArea: z.string().trim().min(1).max(160),
});

export const vendorReviewSchema = z.object({
  applicationId: z.string().trim().min(1),
  decision: z.enum(["in_review", "approved", "rejected"]),
});

export const communityVendorDecisionSchema = z.object({
  vendorId: z.string().trim().min(1),
  decision: z.enum(["approved", "rejected", "revoked"]),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["recurring", "one_time", "subscription"]),
  model: z.enum(["service", "project"]),
  configJson: z.string().trim().min(2),
});

export const categoryReviewSchema = z.object({
  categoryId: z.string().trim().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export const templateCreateSchema = z.object({
  categoryId: z.string().trim().optional(),
  vendorId: z.string().trim().optional(),
  version: z.coerce.number().int().min(1),
  bodyR2Key: z.string().trim().min(1).max(240),
  body: z.string().trim().min(1).max(20000),
  sha256: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "sha256 must be a 64-character hex digest.")
    .optional()
    .or(z.literal("")),
});

export function parseTiersFromForm(form: FormData): z.infer<typeof tierScheduleSchema> {
  const countRaw = String(form.get("tierCount") ?? "");
  const count = Number(countRaw);
  if (!Number.isInteger(count) || count < 1 || count > 12) {
    throw new Response("Provide between 1 and 12 tiers.", { status: 400 });
  }
  const tiers = [];
  for (let index = 0; index < count; index += 1) {
    const maxRaw = String(form.get(`maxHouseholds_${index}`) ?? "").trim();
    const parsed = tierInputSchema.safeParse({
      position: Number(form.get(`position_${index}`) ?? index),
      minHouseholds: Number(form.get(`minHouseholds_${index}`)),
      maxHouseholds: maxRaw === "" ? null : Number(maxRaw),
      priceCents: Number(form.get(`priceCents_${index}`)),
      currency: String(form.get(`currency_${index}`) ?? ""),
      priceUnit: String(form.get(`priceUnit_${index}`) ?? ""),
      serviceLevel: String(form.get(`serviceLevel_${index}`) ?? ""),
      duration: String(form.get(`duration_${index}`) ?? "").trim() || null,
      serviceModel: String(form.get(`serviceModel_${index}`) ?? "").trim() || null,
    });
    if (!parsed.success) {
      throw new Response(parsed.error.issues[0]?.message ?? "Invalid tier.", {
        status: 400,
      });
    }
    tiers.push(parsed.data);
  }
  return tiers;
}

export function parseServices(raw: string): string[] {
  const services = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (services.length === 0) {
    throw new Response("List at least one service.", { status: 400 });
  }
  return services;
}

export function optionalIso(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Response("Timestamps must be valid ISO dates.", { status: 400 });
  }
  return date.toISOString();
}
