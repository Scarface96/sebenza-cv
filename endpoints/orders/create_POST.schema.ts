import { z } from "zod";
import superjson from "superjson";
import { PackageIdArrayValues } from "../../helpers/schema";
import type { PublicSettings } from "../settings/public_GET.schema";

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const schema = z.object({
  packageId: z.enum(PackageIdArrayValues),
  addons: z.object({
    extra_letter: z.number().int().min(0).max(1).optional(),
    extra_z83: z.number().int().min(0).max(10).optional(),
    rush: z.number().int().min(0).max(1).optional(),
  }),
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .min(9, "Please enter your cellphone number")
    .max(20, "That number looks too long"),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email").max(160)]).optional(),
  targetJob: z.string().trim().min(2, "Tell us what job you're applying for").max(200),
  experienceSummary: optionalText(4000),
  jobAd: optionalText(6000),
  closingDate: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker")])
    .optional(),
  postReference: optionalText(120),
  squadNames: optionalText(300),
  heardFrom: z.string().trim().max(40).optional(),
  referralCode: z.string().trim().max(20).optional(),
  popiaConsent: z.literal(true, { error: "Please agree so we can use your details for your order" }),
  /** Honeypot: real people never fill this in. */
  website: z.string().max(0).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  reference: string;
  lines: { label: string; amount: number }[];
  total: number;
  deposit: number;
  balance: number;
  messages: string[];
  settings: PublicSettings;
};

export const postCreateOrder = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/orders/create`, {
    method: "POST",
    body: superjson.stringify(validated),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};