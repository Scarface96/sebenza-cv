// Server-only: writes Sebenza CV documents with Claude, ChatGPT or Gemini (through Floot AI, billed to Floot credits).
// One prompt per document type; every call is logged in ai_generations with the model and credits used.
import { flootAi, FlootAiOutOfCreditsError, FlootAiRateLimitError } from "@floot/ai";
import { getUrl } from "@floot/storage";
import { db } from "./db";
import { aiBrief } from "./aiBrief";
import { pricing } from "./pricing";
import { z83, type Z83Data } from "./z83";
import { documentKinds } from "./documentKinds";
import type { AiProvider, DocumentKind, PackageId } from "./schema";
import type { IntakeAnswers, IntakeFile } from "../endpoints/intake/submit_POST.schema";

const MODELS: Record<AiProvider, string> = {
  claude: "claude-sonnet-latest",
  chatgpt: "gpt-6-luna",
  gemini: "gemini-3.8-flash",
};

class AiWriterError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

type Attachment = { url: string; mimeType: string; name: string };

const emptyAnswers: IntakeAnswers = {
  location: "", languages: "", driversLicence: "", idNumber: "", targetRoles: "", govDepartment: "", govPostName: "",
  education: [], work: [], extras: "", skills: "", references: [], linkedin: "", goals: "", notes: "",
};

const RULES = `RULES
1. Use ONLY the facts provided. Never invent employers, dates, qualifications, numbers, skills, awards or achievements.
2. Turn duties into achievements where the facts allow. If a strong line needs a number or detail the client did not give, write [ASK CLIENT: what to ask] instead of guessing.
3. South African English (UK spelling: organisation, programme, licence). Plain, confident, professional. No clichés such as "hard-working team player" or "go-getter".
4. ATS-friendly: one column, standard headings, no tables, text boxes, icons, emojis or photos.
5. Leave ID number, date of birth, marital status, religion and photo off CVs unless the job advert asks for them.
6. Use keywords from the job advert naturally, only where they truthfully match the client's experience. Never claim a duty, system (e.g. LOGIS, PFMA) or skill from the advert that the facts don't show; list those as gaps in the notes instead.
7. Before you finish, check every line against the client facts and delete anything they don't support.`;

const FORMAT = `FORMAT
Write the document in this simple Markdown only:
- "# " once, for the person's name or the document title
- "## " for section headings
- "### " for a role or qualification line, e.g. "### Admin Clerk | Department of Health, Polokwane"
- "- " for bullet points
- plain lines for paragraphs; **bold** only sparingly
No tables, no links in brackets, no horizontal rules, no code blocks, no commentary before the document.
After the document, write a line with exactly ===NOTES=== and then a short list for the writer: every [ASK CLIENT] item, gaps, and anything to double-check. If there is nothing, write "None".`;

function kindPrompt(kind: DocumentKind, pkg: PackageId): string {
  switch (kind) {
    case "cv":
      if (pkg === "first_job")
        return "Write an entry-level, ATS-friendly CV of ONE page for a matriculant, student or graduate. Lead with a short profile, then Education (with matric subjects/results if given), Skills, Experience (part-time, volunteering, school leadership, projects), and References.";
      if (pkg === "government")
        return "Write a government-style CV (maximum 3 pages) for a South African public service post. Sections: Personal Details (full name, contact details, languages, driver's licence, nationality; include ID number only if the advert asks for it), Profile, Qualifications (highest first), Work Experience (reverse chronological, each with duties matched to the advert's key performance areas and competencies), Skills and Competencies, References. Match the advert's requirements and duties closely.";
      return "Write an ATS-friendly CV of at most 2 pages. Sections in this order: contact line under the name (phone | email | town | LinkedIn if given), Profile (3-4 lines), Key Skills (one bullet list), Experience (reverse chronological; each role as a ### line, then a dates line like 'Mar 2021 – Present', then 3-6 achievement bullets), Education, Additional Information (licence, languages) and References.";
    case "cover_letter":
      return "Write a cover letter under 350 words tailored to the job advert. Start with '# ' and the client's name, then a contact line, then today's date, then 'Dear Hiring Manager' (or the contact person if the advert names one), then a bold RE: line with the position and reference number if given. 3-4 short paragraphs: why this role, 2-3 matching strengths with proof from the facts, close with availability and a call to action. End with 'Yours sincerely' and the name.";
    case "application_email":
      return "Write a short application email to send with the CV. Use '## Subject' followed by one subject line (position + reference number + name), then '## Email' followed by a greeting, 3-5 short sentences, a list of the attachments, and a sign-off with name and cellphone number.";
    case "linkedin":
      return "Rewrite the client's LinkedIn profile. Sections: '## Headline' (one line under 220 characters), '## About' (first person, under 2,000 characters, 3-4 short paragraphs ending with what they are looking for), '## Experience' (each role as a ### line followed by 3-5 bullets), '## Top Skills' (10 bullets, LinkedIn skill names).";
    case "interview_prep":
      return "Write an interview prep sheet. '# Interview prep: <role>'. '## Likely questions' with the 12 questions most likely for this role (### for each question), each followed by a model answer in STAR form (Situation, Task, Action, Result) built ONLY from the client's real experience; where the facts are thin, give a framework answer and mark [ASK CLIENT]. Then '## Questions to ask the panel' (3 bullets) and '## On the day' (5 practical bullets for a South African panel interview).";
    case "gov_checklist":
      return "Write a government application checklist for this advert. '# Application checklist: <post>'. Sections: '## Post details' (department, post, reference number, closing date, salary if given), '## Documents to attach' (bullets: the new Z83 signed and initialled, detailed CV, and exactly the documents the advert asks for, e.g. certified copies of ID, qualifications, driver's licence; note DPSA rule that certification must be within 6 months unless the advert allows longer), '## How to submit' (email/address/online portal and subject line format exactly as the advert says), '## Before you send' (5 checks: latest Z83 effective 01 January 2021, every Z83 question answered or marked N/A, signed and initialled, reference number exactly as advertised, submitted before the closing time).";
    case "job_ad_analysis":
      return "Analyse the job advert for the CV writer (internal, not for the client). Sections: '## Summary' (role, employer, location, closing date, reference, how to apply), '## Must-have requirements' and '## Nice to have' (bullets), '## Top ATS keywords' (15-20 bullets, exact wording from the advert), '## Match with this client' (strong matches, gaps, and a match score out of 100 with one line of reasoning), '## Scam check' (any red flags such as asking for money, WhatsApp-only contact, no company name, unrealistic pay; say 'No obvious red flags' if none).";
    case "z83":
      return "";
  }
}

const Z83_PROMPT = `Fill in the South African DPSA Z83 Application for Employment form (effective 01 January 2021) from the facts.
Return ONLY a JSON object with these keys (strings unless shown):
position, department, reference (exactly as in the advert), availability (when they can start or notice period, only if known),
fullName (format "SURNAME, Full First Names"), dateOfBirth ("DD/MM/YY"), idNumber, passportNumber (only non-South Africans),
saCitizen ("yes"|"no"|""), nationality ("N/A" for South Africans), workPermit ("na" for South Africans, else "yes"|"no"|""),
yearsPrivate, yearsPublic (whole years of experience in each sector, worked out from the work history; "0" if none),
registrationDate, registrationNumber (professional registration if the job needs it, else "N/A"),
preferredLanguage, contactMethod ("E-mail"|"Telephone"|"Post"|"Fax"), contactDetails,
languages: [{language, speak:"good"|"fair"|"poor"|"", writeRead:"good"|"fair"|"poor"|""}] (max 5, only languages the client listed; leave levels "" unless stated),
qualifications: [{institution, qualification, year}] (max 4, highest first),
currentStudy (institution and qualification, or "N/A"),
work: [{employer, post, fromMonth:"MM", fromYear:"YYYY", toMonth:"MM", toYear:"YYYY" or "" if current, reason (reason for leaving, "Currently employed" for the current job; "" if unknown)}] (max 3, most recent first),
reappointmentDetails (leave ""),
references: [{name, relationship, phone}] (max 3).
NEVER answer race, gender, disability, or any of the declaration questions (criminal record, pending cases, dismissal, disciplinary, ill-health discharge, business with the State, re-appointment conditions): do not include those keys. Leave anything unknown as "".`;

function systemPrompt(kind: DocumentKind, pkg: PackageId): string {
  if (kind === "z83") return `You are an expert South African public service recruitment assistant.\n\n${Z83_PROMPT}`;
  return `You are an expert South African CV writer at Sebenza CV. Every document is checked by a human editor before the client sees it.\n\n${RULES}\n\nTASK\n${kindPrompt(kind, pkg)}\n\n${FORMAT}`;
}

async function attachmentsFor(files: IntakeFile[]): Promise<Attachment[]> {
  const usable = files.filter((f) => f.contentType === "application/pdf" || /^image\/(png|jpe?g|webp)$/.test(f.contentType)).slice(0, 4);
  const out: Attachment[] = [];
  for (const f of usable) {
    const r = await getUrl({ visibility: "private", filename: f.key, expiresInSeconds: 1800 });
    if (r.ok) out.push({ url: r.url, mimeType: f.contentType === "image/jpg" ? "image/jpeg" : f.contentType, name: f.name });
  }
  return out;
}

type ModelResult = { text: string; model: string; credits: number };

async function callModel(provider: AiProvider, system: string, userText: string, files: Attachment[], json: boolean): Promise<ModelResult> {
  const model = MODELS[provider];
  // OpenAI's JSON mode requires the word "json" in the user message itself.
  const user = json ? `${userText}\n\nReply with the json object only.` : userText;
  if (provider === "claude") {
    const content: any[] = [{ type: "text", text: user }];
    for (const f of files) {
      if (f.mimeType === "application/pdf") content.push({ type: "document", source: { type: "url", url: f.url } });
      else content.push({ type: "image", source: { type: "url", url: f.url } });
    }
    const r = await flootAi.chat({
      model: "claude-sonnet-latest",
      max_tokens: 16000,
      system,
      messages: [{ role: "user", content }],
      output_config: { effort: "low" },
    });
    if (r.stop_reason === "refusal") throw new AiWriterError("Claude declined this request. Try another model.", 422);
    const text = r.content.flatMap((b: any) => (b.type === "text" ? [b.text as string] : [])).join("");
    return { text, model: (r as any).model ?? model, credits: r.flootCredits?.consumed ?? 0 };
  }
  if (provider === "gemini") {
    const parts: any[] = [{ text: user }];
    for (const f of files) parts.push({ fileData: { mimeType: f.mimeType, fileUri: f.url } });
    const r = await flootAi.chat({
      model: "gemini-3.8-flash",
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        thinkingConfig: { thinkingLevel: "low" },
        ...(json ? { responseMimeType: "application/json" } : {}),
      },
    } as any);
    const cand = (r as any).candidates?.[0];
    const text = ((cand?.content?.parts ?? []) as any[]).filter((p) => typeof p.text === "string" && !p.thought).map((p) => p.text).join("");
    return { text, model, credits: (r as any).flootCredits?.consumed ?? 0 };
  }
  const content: any[] = [{ type: "input_text", text: user }];
  for (const f of files) {
    if (f.mimeType === "application/pdf") content.push({ type: "input_file", file_url: f.url });
    else content.push({ type: "input_image", image_url: f.url });
  }
  const r = await flootAi.chat({
    model: "gpt-6-luna",
    instructions: system,
    input: [{ type: "message", role: "user", content }],
    reasoning: { effort: "low" },
    ...(json ? { text: { format: { type: "json_object" } } } : {}),
  } as any);
  const text = ((r as any).output ?? [])
    .filter((o: any) => o.type === "message")
    .flatMap((o: any) => o.content ?? [])
    .filter((c: any) => c.type === "output_text")
    .map((c: any) => c.text)
    .join("");
  return { text, model, credits: (r as any).flootCredits?.consumed ?? 0 };
}

function splitNotes(text: string): { body: string; notes: string } {
  let t = text.trim().replace(/^```(?:markdown|md)?\s*/i, "").replace(/```\s*$/i, "");
  const idx = t.indexOf("===NOTES===");
  if (idx === -1) return { body: t.trim(), notes: "" };
  const notes = t.slice(idx + "===NOTES===".length).trim();
  t = t.slice(0, idx).trim().replace(/```\s*$/i, "");
  return { body: t.trim(), notes: /^none\.?$/i.test(notes) ? "" : notes };
}

function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a !== -1 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new AiWriterError("The AI returned an unreadable answer. Try again or pick another model.", 502);
  }
}

export type OrderForAi = {
  id: number;
  reference: string;
  fullName: string;
  email: string | null;
  phone: string;
  package: PackageId;
  targetJob: string;
  jobAd: string | null;
  closingDate: string | null;
  postReference: string | null;
  experienceSummary: string | null;
  priceLines: { label: string; amount: number }[];
};

export type WriterContext = {
  order: OrderForAi;
  answers: IntakeAnswers | null;
  files: IntakeFile[];
  /** Latest CV text for this order, used as the source of truth for letters, LinkedIn and Z83. */
  cvBody: string | null;
};

async function loadWriterContext(orderId: number): Promise<WriterContext> {
  const order = await db
    .selectFrom("orders")
    .select(["id", "reference", "fullName", "email", "phone", "package", "targetJob", "jobAd", "closingDate", "postReference", "experienceSummary", "priceLines", "dataErased"])
    .where("id", "=", orderId)
    .executeTakeFirst();
  if (!order) throw new AiWriterError("Order not found", 404);
  if (order.dataErased) throw new AiWriterError("This client's details were erased.", 400);
  const [intake, cv] = await Promise.all([
    db.selectFrom("intakes").select(["answers", "files"]).where("orderId", "=", orderId).executeTakeFirst(),
    db
      .selectFrom("orderDocuments")
      .select("body")
      .where("orderId", "=", orderId)
      .where("kind", "=", "cv")
      .where("body", "<>", "")
      .orderBy("approvedAt", (ob) => ob.desc().nullsLast())
      .orderBy("updatedAt", "desc")
      .executeTakeFirst(),
  ]);
  return {
    order: { ...order, priceLines: order.priceLines as { label: string; amount: number }[] },
    answers: intake ? (intake.answers as IntakeAnswers) : null,
    files: intake ? (intake.files as IntakeFile[]) : [],
    cvBody: cv?.body?.trim() ? cv.body : null,
  };
}

function factsText(ctx: WriterContext, jobAd?: string, instructions?: string, kind?: DocumentKind): string {
  const order = { ...ctx.order, jobAd: jobAd?.trim() ? jobAd : ctx.order.jobAd };
  const brief = aiBrief(order, ctx.answers ?? emptyAnswers);
  let s = `CLIENT FACTS (order ${order.reference}, ${pricing.getPackage(order.package).name})\n`;
  s += brief.slice(brief.indexOf("TARGET JOB"));
  if (!ctx.answers) s += "\nNote: the client has not filled in the details form yet; rely on the order form and any attached files.\n";
  const id = ctx.answers?.idNumber;
  if (id) {
    const dob = z83.dobFromId(id);
    const citizen = z83.citizenFromId(id);
    s += `\nFROM THE SA ID NUMBER: ${dob ? `born ${dob} (DD/MM/YY)` : "date of birth unclear"}; ${citizen === "yes" ? "South African citizen" : citizen === "no" ? "permanent resident (not a citizen)" : "citizenship unclear"}.\n`;
  }
  if (ctx.cvBody && kind !== "cv") s += `\nTHE CLIENT'S CV (already checked; treat as the source of truth)\n${ctx.cvBody}\n`;
  s += `\nToday's date: ${new Date().toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" })}\n`;
  if (instructions?.trim()) s += `\nEXTRA INSTRUCTIONS FROM THE EDITOR\n${instructions.trim()}\n`;
  return s;
}

async function logGeneration(v: {
  orderId: number | null;
  documentId?: number | null;
  kind: DocumentKind;
  provider: AiProvider;
  model: string;
  credits: number;
  durationMs: number;
  success: boolean;
  error?: string | null;
}) {
  try {
    await db
      .insertInto("aiGenerations")
      .values({
        orderId: v.orderId,
        documentId: v.documentId ?? null,
        kind: v.kind,
        provider: v.provider,
        model: v.model,
        credits: v.credits,
        durationMs: v.durationMs,
        success: v.success,
        error: v.error ?? null,
      })
      .execute();
  } catch (e) {
    console.error("ai_generations log failed", e);
  }
}

function mapError(e: unknown): AiWriterError {
  if (e instanceof AiWriterError) return e;
  if (e instanceof FlootAiOutOfCreditsError)
    return new AiWriterError("AI features are temporarily unavailable. Please top up your Floot credits.", 503, "OUT_OF_CREDITS");
  if (e instanceof FlootAiRateLimitError) return new AiWriterError("Too many AI requests this minute. Wait a minute and try again.", 429);
  console.error("AI writer failed", e);
  return new AiWriterError("The AI model didn't respond. Try again or pick another model.", 502);
}

type WrittenDoc = { title: string; body: string; notes: string; z83: Z83Data | null; model: string; credits: number };

/** Writes one document with one model. Does not save it. Failed calls are logged here; successes by the caller. */
async function writeDocument(
  ctx: WriterContext,
  kind: DocumentKind,
  provider: AiProvider,
  opts: { jobAd?: string; instructions?: string } = {},
): Promise<WrittenDoc> {
  const started = Date.now();
  const files = await attachmentsFor(ctx.files);
  const user =
    factsText(ctx, opts.jobAd, opts.instructions, kind) +
    (files.length ? `\nATTACHED FILES (client uploads: ${files.map((f) => f.name).join(", ")}). Use them only to confirm or add facts.\n` : "");
  try {
    const res = await callModel(provider, systemPrompt(kind, ctx.order.package), user, files, kind === "z83");
    const title = `${documentKinds.label(kind)} · ${documentKinds.providerLabel(provider)}`;
    let out: WrittenDoc;
    if (kind === "z83") {
      const ai = z83.normalize(parseJson(res.text));
      const base = z83.prefill(ctx.order, ctx.answers);
      const data = z83.merge(base, ai, null);
      out = { title, body: "", notes: "", z83: data, model: res.model, credits: res.credits };
    } else {
      const { body, notes } = splitNotes(res.text);
      if (!body) throw new AiWriterError("The AI returned an empty document. Try again or pick another model.", 502);
      out = { title, body, notes, z83: null, model: res.model, credits: res.credits };
    }
    return out;
  } catch (e) {
    const err = mapError(e);
    await logGeneration({ orderId: ctx.order.id, kind, provider, model: MODELS[provider], credits: 0, durationMs: Date.now() - started, success: false, error: err.message });
    throw err;
  }
}

/** Writes and saves a new draft document; logs the generation against it. */
async function generateAndSave(
  ctx: WriterContext,
  kind: DocumentKind,
  provider: AiProvider,
  opts: { jobAd?: string; instructions?: string } = {},
) {
  const started = Date.now();
  const doc = await writeDocument(ctx, kind, provider, opts);
  const row = await db
    .insertInto("orderDocuments")
    .values({
      orderId: ctx.order.id,
      kind,
      title: doc.title,
      body: doc.body,
      z83: doc.z83,
      aiNotes: doc.notes || null,
      provider,
      aiModel: doc.model,
    })
    .returningAll()
    .executeTakeFirstOrThrow();
  await logGeneration({ orderId: ctx.order.id, documentId: row.id, kind, provider, model: doc.model, credits: doc.credits, durationMs: Date.now() - started, success: true });
  return row;
}

/** Rewrites an existing text document following the editor's instructions. */
async function reviseDocument(
  ctx: WriterContext,
  doc: { id: number; kind: DocumentKind; body: string },
  provider: AiProvider,
  instructions: string,
): Promise<{ body: string; notes: string; model: string }> {
  const started = Date.now();
  if (doc.kind === "z83") throw new AiWriterError("Edit the Z83 in the form instead.", 400);
  const system = `${systemPrompt(doc.kind, ctx.order.package)}\n\nYou are now REVISING an existing draft. Keep everything that is correct, apply the editor's instructions, keep the same format, and do not add facts that are not in the client facts.`;
  const user = `${factsText(ctx, undefined, undefined, doc.kind)}\n\nCURRENT DRAFT\n${doc.body}\n\nEDITOR'S INSTRUCTIONS\n${instructions.trim()}`;
  try {
    const res = await callModel(provider, system, user, [], false);
    const { body, notes } = splitNotes(res.text);
    if (!body) throw new AiWriterError("The AI returned an empty document. Try again.", 502);
    await logGeneration({ orderId: ctx.order.id, documentId: doc.id, kind: doc.kind, provider, model: res.model, credits: res.credits, durationMs: Date.now() - started, success: true });
    return { body, notes, model: res.model };
  } catch (e) {
    const err = mapError(e);
    await logGeneration({ orderId: ctx.order.id, documentId: doc.id, kind: doc.kind, provider, model: MODELS[provider], credits: 0, durationMs: Date.now() - started, success: false, error: err.message });
    throw err;
  }
}

/** Turns any thrown error into { message, status, code } for an endpoint response. */
function toHttpError(e: unknown): { message: string; status: number; code?: string } {
  if (e instanceof AiWriterError) return { message: e.message, status: e.status, code: e.code };
  const status = (e as { status?: number }).status;
  if (status) return { message: e instanceof Error ? e.message : "Failed", status };
  console.error("AI studio request failed", e);
  return { message: e instanceof Error ? e.message : "Something went wrong", status: 500 };
}

export const aiWriter = {
  models: MODELS,
  Error: AiWriterError,
  loadContext: loadWriterContext,
  write: writeDocument,
  generateAndSave,
  revise: reviseDocument,
  toHttpError,
};
