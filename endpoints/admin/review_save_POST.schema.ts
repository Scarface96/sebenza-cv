import { z } from "zod";
import superjson from "superjson";
import { PackageIdArrayValues, ReviewStatusArrayValues } from "../../helpers/schema";

export const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), id: z.number().int().positive(), status: z.enum(ReviewStatusArrayValues) }),
  z.object({ action: z.literal("delete"), id: z.number().int().positive() }),
  z.object({
    action: z.literal("create"),
    displayName: z.string().trim().min(2, "Enter the client's display name").max(40),
    location: z.string().trim().max(60).optional(),
    package: z.enum(PackageIdArrayValues).optional(),
    rating: z.number().int().min(1).max(5),
    body: z.string().trim().min(10, "Paste the client's words").max(800),
    source: z.enum(["whatsapp", "facebook", "email", "other"]),
    consentConfirmed: z.literal(true, { error: "Only add reviews the client agreed to share" }),
  }),
]);

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postReviewSave = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/review_save`, {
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