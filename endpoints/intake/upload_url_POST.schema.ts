import { z } from "zod";
import superjson from "superjson";

export const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/webp",
] as const;

export const schema = z.object({
  reference: z.string().trim().min(4).max(20),
  phone: z.string().trim().min(9).max(20),
  filename: z.string().trim().min(1).max(200),
  contentType: z.enum(ALLOWED_TYPES, { error: "Please upload a PDF, Word document or photo" }),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024, "Each file can be up to 10 MB"),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { presignedUrl: string; headers: Record<string, string>; key: string };

export const postIntakeUploadUrl = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/intake/upload_url`, {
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