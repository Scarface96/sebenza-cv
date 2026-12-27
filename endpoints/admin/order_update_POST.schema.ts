import { z } from "zod";
import superjson from "superjson";
import { OrderStatusArrayValues } from "../../helpers/schema";

export const schema = z.object({
  id: z.number().int().positive(),
  status: z.enum(OrderStatusArrayValues).optional(),
  amountPaid: z.number().int().min(0).max(100000).optional(),
  adminNotes: z.string().max(4000).optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postOrderUpdate = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/order_update`, {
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