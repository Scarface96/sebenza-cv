import { z } from "zod";
import superjson from "superjson";
import { DocumentStatusArrayValues } from "../../helpers/schema";
import { z83 } from "../../helpers/z83";
import type { AdminDocument } from "./documents_GET.schema";

export const schema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(160).optional(),
  body: z.string().max(60000).optional(),
  z83: z83.schema.optional(),
  aiNotes: z.string().max(10000).nullable().optional(),
  status: z.enum(DocumentStatusArrayValues).optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { document: AdminDocument; orderMovedToDraftSent: boolean };

export const postDocumentSave = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/document_save`, {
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