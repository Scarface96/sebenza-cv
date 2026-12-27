import { z } from "zod";
import superjson from "superjson";
import { AiProviderArrayValues, DocumentKindArrayValues } from "../../helpers/schema";
import type { AdminDocument } from "./documents_GET.schema";

export const schema = z.object({
  orderId: z.number().int().positive(),
  kind: z.enum(DocumentKindArrayValues),
  /** One model, several to compare side by side, or none for a blank document you write yourself. */
  providers: z.array(z.enum(AiProviderArrayValues)).max(3),
  jobAd: z.string().max(20000).optional(),
  instructions: z.string().max(2000).optional(),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = {
  documents: AdminDocument[];
  errors: { provider: string; error: string; code?: string }[];
};

export const postDocumentGenerate = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/admin/document_generate`, {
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