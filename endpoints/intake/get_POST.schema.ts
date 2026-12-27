import { z } from "zod";
import superjson from "superjson";
import type { OrderStatus, PackageId } from "../../helpers/schema";
import type { IntakeAnswers, IntakeFile } from "./submit_POST.schema";

export const schema = z.object({
  reference: z.string().trim().min(4, "Enter your order number").max(20),
  phone: z.string().trim().min(9, "Enter the cellphone number you ordered with").max(20),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = {
  order: {
    reference: string;
    fullName: string;
    email: string | null;
    package: PackageId;
    status: OrderStatus;
    targetJob: string;
    closingDate: string | null;
    postReference: string | null;
  };
  intake: { answers: IntakeAnswers; files: IntakeFile[]; updatedAt: Date } | null;
};

export const postIntakeGet = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/intake/get`, {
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