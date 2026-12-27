import { z } from "zod";
import superjson from "superjson";
import { AiProviderArrayValues } from "../../helpers/schema";
import type { AdminDocument } from "./documents_GET.schema";

export const schema = z.object({
  id: z.number().int().positive(),
  provider: z.enum(AiProviderArrayValues),
  /** What to change, e.g. "Shorter profile", "Add the client's feedback", "Translate into Afrikaans". */
  instructions: z.string().trim().min(3, "Say what to change").max(2000),
  /** Unsaved text from the editor, so the AI revises what you see. */
  body: z.string().max(60000).optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { document: AdminDocument };

export const postDocumentRevise = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/document_revise`, {
    method: "POST",
    body: superjson.stringify(validated),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!result.ok) {
    const err = superjson.parse<{ error: string; code?: string }>(await result.text());
    throw Object.assign(new Error(err.error), { code: err.code });
  }
  return superjson.parse<OutputType>(await result.text());
};