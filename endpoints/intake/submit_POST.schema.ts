import { z } from "zod";
import superjson from "superjson";

const t = (max: number) => z.string().trim().max(max);

export const answersSchema = z.object({
  location: t(120),
  languages: t(200),
  driversLicence: t(60),
  idNumber: z.union([z.literal(""), z.string().trim().regex(/^\d{13}$/, "An SA ID number has 13 digits")]),
  targetRoles: t(300),
  govDepartment: t(160),
  govPostName: t(160),
  education: z
    .array(z.object({ institution: t(160), qualification: t(160), year: t(20), status: t(40) }))
    .max(8),
  work: z
    .array(
      z.object({
        title: t(120),
        employer: t(160),
        place: t(120),
        start: t(30),
        end: t(30),
        details: t(2000),
      }),
    )
    .max(10),
  extras: t(3000),
  skills: t(2000),
  references: z.array(z.object({ name: t(120), role: t(120), organisation: t(160), phone: t(30) })).max(3),
  linkedin: t(200),
  goals: t(2000),
  notes: t(2000),
});

export type IntakeAnswers = z.infer<typeof answersSchema>;

export const fileSchema = z.object({
  key: z.string().max(300),
  name: z.string().max(200),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  contentType: z.string().max(120),
});
export type IntakeFile = z.infer<typeof fileSchema>;

export const schema = z.object({
  reference: z.string().trim().min(4).max(20),
  phone: z.string().trim().min(9).max(20),
  answers: answersSchema,
  files: z.array(fileSchema).max(8, "You can upload up to 8 files"),
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postIntakeSubmit = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/intake/submit`, {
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