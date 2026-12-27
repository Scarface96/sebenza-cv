import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  reference: z.string().trim().min(4).max(20),
  phone: z.string().trim().min(9).max(20),
  rating: z.number().int().min(1, "Choose a star rating").max(5),
  body: z.string().trim().min(10, "Please write at least a sentence").max(800, "Please keep it under 800 characters"),
  displayName: z.string().trim().min(2, "Enter the name to show, e.g. Thabo M.").max(40),
  location: z.string().trim().max(60).optional(),
  consentPublish: z.literal(true, { error: "Please agree so we can show your review" }),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postSubmitReview = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/reviews/submit`, {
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