import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  whatsappNumber: z.string().trim().max(20),
  businessEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(160)]),
  bankName: z.string().trim().max(80),
  accountHolder: z.string().trim().max(120),
  accountNumber: z.string().trim().max(30),
  branchCode: z.string().trim().max(20),
  paymentLink: z.union([
    z.literal(""),
    z.string().trim().max(300).regex(/^https:\/\/\S+$/, "Paste the full payment link, starting with https://"),
  ]),
  paymentLinkLabel: z.string().trim().max(60),
  cashSendNumber: z.string().trim().max(20),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postAdminSettings = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/settings`, {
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