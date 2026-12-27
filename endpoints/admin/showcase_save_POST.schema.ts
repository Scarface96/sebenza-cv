import { z } from "zod";
import superjson from "superjson";
import { PackageIdArrayValues } from "../../helpers/schema";

export const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert"),
    id: z.number().int().positive().optional(),
    title: z.string().trim().min(3, "Give it a short title, e.g. Retail worker to Sales Assistant").max(80),
    package: z.enum(PackageIdArrayValues).optional(),
    beforeText: z.string().trim().min(10, "Paste a short 'before' extract").max(700),
    afterText: z.string().trim().min(10, "Paste the 'after' version").max(900),
    consentConfirmed: z.literal(true, { error: "Only publish with the client's permission" }),
    published: z.boolean(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  }),
  z.object({ action: z.literal("delete"), id: z.number().int().positive() }),
]);

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postShowcaseSave = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/showcase_save`, {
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