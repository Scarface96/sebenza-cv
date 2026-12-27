import { z } from "zod";
import superjson from "superjson";
import type { IntakeAnswers } from "../intake/submit_POST.schema";

export const schema = z.object({ orderId: z.coerce.number().int().positive() });
export type InputType = z.input<typeof schema>;
export type OutputType = {
  intake: {
    answers: IntakeAnswers;
    files: { name: string; url: string | null; sizeBytes: number; contentType: string }[];
    submittedAt: Date;
    updatedAt: Date;
  } | null;
};

export const getAdminIntake = async (input: InputType, init?: RequestInit): Promise<OutputType> => {
  const v = schema.parse(input);
  const result = await fetch(`/_api/admin/intake?orderId=${v.orderId}`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};