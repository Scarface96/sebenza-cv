import { z } from "zod";
import superjson from "superjson";
import { PackageIdArrayValues } from "../../helpers/schema";

export const schema = z.object({
  packageId: z.enum(PackageIdArrayValues),
  addons: z.object({
    extra_letter: z.number().int().min(0).max(1).optional(),
    extra_z83: z.number().int().min(0).max(10).optional(),
    rush: z.number().int().min(0).max(1).optional(),
  }),
  phone: z.string().trim().max(20),
  referralCode: z.string().trim().max(20).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  lines: { label: string; amount: number }[];
  total: number;
  deposit: number;
  balance: number;
  messages: string[];
};

export const postQuote = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/orders/quote`, {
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