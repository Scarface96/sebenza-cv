import { z } from "zod";
import superjson from "superjson";
import type { DocumentKind, DocumentStatus } from "../../helpers/schema";
import type { Z83Data } from "../../helpers/z83";

export const schema = z.object({
  reference: z.string().trim().min(4).max(20),
  phone: z.string().trim().min(9).max(20),
});

export type InputType = z.infer<typeof schema>;

export type ClientDocument = {
  id: number;
  kind: DocumentKind;
  title: string;
  body: string;
  z83: Z83Data | null;
  status: DocumentStatus;
  clientFeedback: string | null;
  sharedAt: Date | null;
  approvedAt: Date | null;
};

export type OutputType = { documents: ClientDocument[] };

export const postClientDocuments = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/client/documents`, {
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