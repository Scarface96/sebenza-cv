import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  documentId: z.number().int().positive(),
  format: z.enum(["pdf", "docx"]),
  /** Clients prove access with their order number + cellphone. The owner needs neither. */
  reference: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(20).optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { url: string; filename: string };

export const postDocumentExport = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/documents/export`, {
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