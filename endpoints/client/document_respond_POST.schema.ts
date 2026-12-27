import { z } from "zod";
import superjson from "superjson";
import { z83 } from "../../helpers/z83";
import type { ClientDocument } from "./documents_POST.schema";

export const schema = z.object({
  reference: z.string().trim().min(4).max(20),
  phone: z.string().trim().min(9).max(20),
  documentId: z.number().int().positive(),
  /** save = keep Z83 answers without approving yet. */
  action: z.enum(["approve", "request_changes", "save"]),
  feedback: z.string().trim().max(3000).optional(),
  z83: z83.schema.optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { document: ClientDocument };

export const postClientDocumentRespond = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/client/document_respond`, {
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