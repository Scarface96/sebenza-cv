// Shared (frontend + backend): the data behind the official DPSA Z83 (Application for Employment,
// effective 01 January 2021), its validation, and a deterministic pre-fill from an order + intake.
import { z } from "zod";
import type { IntakeAnswers } from "../endpoints/intake/submit_POST.schema";

const s = (max: number) => z.string().max(max);
const yn = z.enum(["", "yes", "no", "na"]);
export type YesNo = z.infer<typeof yn>;
const level = z.enum(["", "good", "fair", "poor"]);

const schema = z.object({
  // A. The advertised post
  position: s(200),
  department: s(200),
  reference: s(120),
  availability: s(200),
  // B. Personal information
  fullName: s(160),
  dateOfBirth: s(20),
  idNumber: s(20),
  passportNumber: s(30),
  race: z.enum(["", "African", "White", "Coloured", "Indian", "Other"]),
  gender: z.enum(["", "Female", "Male"]),
  disability: yn,
  saCitizen: yn,
  nationality: s(80),
  workPermit: yn,
  criminalOffence: yn,
  criminalDetails: s(300),
  pendingCriminal: yn,
  pendingCriminalDetails: s(300),
  dismissedMisconduct: yn,
  dismissedDetails: s(300),
  pendingDisciplinary: yn,
  pendingDisciplinaryDetails: s(300),
  resignedPendingDisciplinary: yn,
  dischargedIllHealth: yn,
  businessWithState: yn,
  businessDetails: s(300),
  relinquishBusiness: yn,
  yearsPrivate: s(10),
  yearsPublic: s(10),
  registrationDate: s(20),
  registrationNumber: s(60),
  // C. Contact details
  preferredLanguage: s(40),
  contactMethod: z.enum(["", "Post", "E-mail", "Fax", "Telephone"]),
  contactDetails: s(300),
  // D. Language proficiency
  languages: z.array(z.object({ language: s(30), speak: level, writeRead: level })).max(5),
  // E. Qualifications
  qualifications: z.array(z.object({ institution: s(160), qualification: s(160), year: s(10) })).max(4),
  currentStudy: s(200),
  // F. Work experience
  work: z
    .array(
      z.object({
        employer: s(120),
        post: s(120),
        fromMonth: s(2),
        fromYear: s(4),
        toMonth: s(2),
        toYear: s(4),
        reason: s(160),
      }),
    )
    .max(3),
  reappointmentCondition: yn,
  reappointmentDetails: s(300),
  // G. References
  references: z.array(z.object({ name: s(120), relationship: s(80), phone: s(30) })).max(3),
});

export type Z83Data = z.infer<typeof schema>;

function empty(): Z83Data {
  return {
    position: "",
    department: "",
    reference: "",
    availability: "",
    fullName: "",
    dateOfBirth: "",
    idNumber: "",
    passportNumber: "",
    race: "",
    gender: "",
    disability: "",
    saCitizen: "",
    nationality: "",
    workPermit: "",
    criminalOffence: "",
    criminalDetails: "",
    pendingCriminal: "",
    pendingCriminalDetails: "",
    dismissedMisconduct: "",
    dismissedDetails: "",
    pendingDisciplinary: "",
    pendingDisciplinaryDetails: "",
    resignedPendingDisciplinary: "",
    dischargedIllHealth: "",
    businessWithState: "",
    businessDetails: "",
    relinquishBusiness: "",
    yearsPrivate: "",
    yearsPublic: "",
    registrationDate: "",
    registrationNumber: "",
    preferredLanguage: "",
    contactMethod: "",
    contactDetails: "",
    languages: [],
    qualifications: [],
    currentStudy: "",
    work: [],
    reappointmentCondition: "",
    reappointmentDetails: "",
    references: [],
  };
}

/**
 * Questions the applicant must answer personally (equity data and the legal declarations).
 * The AI never answers these; the client confirms them in their documents area.
 */
const clientOnly = [
  "race",
  "gender",
  "disability",
  "criminalOffence",
  "pendingCriminal",
  "dismissedMisconduct",
  "pendingDisciplinary",
  "resignedPendingDisciplinary",
  "dischargedIllHealth",
  "businessWithState",
  "relinquishBusiness",
  "reappointmentCondition",
] as const satisfies readonly (keyof Z83Data)[];

const str = (v: unknown, max: number) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "").trim().slice(0, max);
function pick<T extends string>(v: unknown, allowed: readonly T[]): T | "" {
  if (typeof v !== "string") return "";
  const found = allowed.find((a) => a.toLowerCase() === v.trim().toLowerCase());
  return found ?? "";
}
const ynValues = ["yes", "no", "na"] as const;
const levels = ["good", "fair", "poor"] as const;
const arr = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];

/** Turns anything (AI output, an old saved value) into valid Z83Data, trimming over-long values. */
function normalize(raw: unknown): Z83Data {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const e = empty();
  const out: Z83Data = { ...e };
  const textKeys: [keyof Z83Data, number][] = [
    ["position", 200], ["department", 200], ["reference", 120], ["availability", 200], ["fullName", 160],
    ["dateOfBirth", 20], ["idNumber", 20], ["passportNumber", 30], ["nationality", 80], ["criminalDetails", 300],
    ["pendingCriminalDetails", 300], ["dismissedDetails", 300], ["pendingDisciplinaryDetails", 300], ["businessDetails", 300],
    ["yearsPrivate", 10], ["yearsPublic", 10], ["registrationDate", 20], ["registrationNumber", 60], ["preferredLanguage", 40],
    ["contactDetails", 300], ["currentStudy", 200], ["reappointmentDetails", 300],
  ];
  for (const [k, max] of textKeys) (out as Record<string, unknown>)[k] = str(r[k], max);
  const ynKeys: (keyof Z83Data)[] = [
    "disability", "saCitizen", "workPermit", "criminalOffence", "pendingCriminal", "dismissedMisconduct", "pendingDisciplinary",
    "resignedPendingDisciplinary", "dischargedIllHealth", "businessWithState", "relinquishBusiness", "reappointmentCondition",
  ];
  for (const k of ynKeys) (out as Record<string, unknown>)[k] = pick(r[k], ynValues);
  out.race = pick(r.race, ["African", "White", "Coloured", "Indian", "Other"] as const);
  out.gender = pick(r.gender, ["Female", "Male"] as const);
  out.contactMethod = pick(r.contactMethod, ["Post", "E-mail", "Fax", "Telephone"] as const);
  out.languages = arr(r.languages)
    .slice(0, 5)
    .map((l) => ({ language: str(l.language, 30), speak: pick(l.speak, levels), writeRead: pick(l.writeRead, levels) }))
    .filter((l) => l.language);
  out.qualifications = arr(r.qualifications)
    .slice(0, 4)
    .map((q) => ({ institution: str(q.institution, 160), qualification: str(q.qualification, 160), year: str(q.year, 10) }))
    .filter((q) => q.institution || q.qualification);
  out.work = arr(r.work)
    .slice(0, 3)
    .map((w) => ({
      employer: str(w.employer, 120),
      post: str(w.post, 120),
      fromMonth: str(w.fromMonth, 2),
      fromYear: str(w.fromYear, 4),
      toMonth: str(w.toMonth, 2),
      toYear: str(w.toYear, 4),
      reason: str(w.reason, 160),
    }))
    .filter((w) => w.employer || w.post);
  out.references = arr(r.references)
    .slice(0, 3)
    .map((x) => ({ name: str(x.name, 120), relationship: str(x.relationship, 80), phone: str(x.phone, 30) }))
    .filter((x) => x.name);
  return out;
}

/** DD/MM/YY from a 13-digit SA ID number (YYMMDD...), or "" if it isn't valid. */
function dobFromId(id: string): string {
  const d = id.replace(/\D/g, "");
  if (d.length !== 13) return "";
  const yy = d.slice(0, 2);
  const mm = Number(d.slice(2, 4));
  const dd = Number(d.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  return `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")}/${yy}`;
}

/** Gender is encoded in an SA ID number (digits 7-10: 0000-4999 female, 5000-9999 male). */
function genderFromId(id: string): "" | "Female" | "Male" {
  const d = id.replace(/\D/g, "");
  if (d.length !== 13) return "";
  return Number(d.slice(6, 10)) >= 5000 ? "Male" : "Female";
}

/** Citizenship digit (11th): 0 = SA citizen, 1 = permanent resident. */
function citizenFromId(id: string): YesNo {
  const d = id.replace(/\D/g, "");
  if (d.length !== 13) return "";
  return d[10] === "0" ? "yes" : d[10] === "1" ? "no" : "";
}

interface PrefillOrder {
  fullName: string;
  email: string | null;
  phone: string;
  targetJob: string;
  postReference: string | null;
}

/** Facts we can fill without AI or guessing. Never answers the declaration questions. */
function prefill(order: PrefillOrder, a: IntakeAnswers | null): Z83Data {
  const d = empty();
  d.position = a?.govPostName || order.targetJob || "";
  d.department = a?.govDepartment || "";
  d.reference = order.postReference || "";
  // The Z83 asks for "Surname and Full names": SURNAME, First Names.
  const parts = order.fullName.trim().split(/\s+/);
  d.fullName = parts.length > 1 ? `${parts[parts.length - 1].toUpperCase()}, ${parts.slice(0, -1).join(" ")}` : order.fullName.trim();
  if (a?.idNumber) {
    d.idNumber = a.idNumber;
    d.dateOfBirth = dobFromId(a.idNumber);
    const c = citizenFromId(a.idNumber);
    if (c === "yes") {
      d.saCitizen = "yes";
      d.nationality = "N/A";
      d.workPermit = "na";
      d.passportNumber = "";
    }
  }
  if (order.email) {
    d.contactMethod = "E-mail";
    d.contactDetails = `${order.email}${order.phone ? ` | Cell: +${order.phone}` : ""}`;
  } else if (order.phone) {
    d.contactMethod = "Telephone";
    d.contactDetails = `+${order.phone}`;
  }
  if (a) {
    d.qualifications = a.education
      .filter((e) => e.institution || e.qualification)
      .slice(0, 4)
      .map((e) => ({ institution: e.institution, qualification: e.qualification, year: e.year }));
    d.work = a.work
      .filter((w) => w.title || w.employer)
      .slice(0, 3)
      .map((w) => ({ employer: w.employer, post: w.title, fromMonth: "", fromYear: "", toMonth: "", toYear: "", reason: "" }));
    d.references = a.references
      .filter((r) => r.name)
      .slice(0, 3)
      .map((r) => ({ name: r.name, relationship: [r.role, r.organisation].filter(Boolean).join(", "), phone: r.phone }));
  }
  return d;
}

/** Merge AI suggestions over the deterministic pre-fill: facts we know win, the AI fills gaps, client-only stays blank. */
function merge(base: Z83Data, ai: Z83Data, keepClientAnswersFrom?: Z83Data | null): Z83Data {
  const out: Z83Data = { ...base };
  for (const key of Object.keys(base) as (keyof Z83Data)[]) {
    const b = base[key];
    const v = ai[key];
    const baseEmpty = Array.isArray(b) ? b.length === 0 : b === "";
    if (baseEmpty) (out as Record<string, unknown>)[key] = v;
  }
  // Work rows: keep employer/post from intake but take dates and reasons from the AI when rows line up.
  if (base.work.length && ai.work.length) {
    out.work = base.work.map((w, i) => {
      const m = ai.work.find((x) => x.employer && w.employer && x.employer.toLowerCase().includes(w.employer.toLowerCase().slice(0, 6))) ?? ai.work[i];
      return m ? { ...w, fromMonth: w.fromMonth || m.fromMonth, fromYear: w.fromYear || m.fromYear, toMonth: w.toMonth || m.toMonth, toYear: w.toYear || m.toYear, reason: w.reason || m.reason } : w;
    });
  }
  for (const k of clientOnly) (out as Record<string, unknown>)[k] = keepClientAnswersFrom ? keepClientAnswersFrom[k] : "";
  return out;
}

type Missing = { key: string; label: string; clientOnly: boolean };

/** Everything still blank that the form needs. All Z83 sections are compulsory: blanks get applications disqualified. */
function missing(d: Z83Data): Missing[] {
  const m: Missing[] = [];
  const need = (cond: boolean, key: string, label: string) => {
    if (cond) m.push({ key, label, clientOnly: (clientOnly as readonly string[]).includes(key) });
  };
  need(!d.position, "position", "Position applied for");
  need(!d.department, "department", "Department");
  need(!d.reference, "reference", "Reference number");
  need(!d.availability, "availability", "When you can start / notice period");
  need(!d.fullName, "fullName", "Surname and full names");
  need(!d.dateOfBirth, "dateOfBirth", "Date of birth");
  need(!d.idNumber && !d.passportNumber, "idNumber", "ID or passport number");
  need(!d.race, "race", "Race");
  need(!d.gender, "gender", "Gender");
  need(!d.disability, "disability", "Disability");
  need(!d.saCitizen, "saCitizen", "South African citizen?");
  need(d.saCitizen === "no" && !d.nationality, "nationality", "Nationality");
  need(d.saCitizen === "no" && !d.workPermit, "workPermit", "Valid work permit?");
  need(!d.criminalOffence, "criminalOffence", "Criminal offence question");
  need(d.criminalOffence === "yes" && !d.criminalDetails, "criminalDetails", "Criminal offence details");
  need(!d.pendingCriminal, "pendingCriminal", "Pending criminal case question");
  need(d.pendingCriminal === "yes" && !d.pendingCriminalDetails, "pendingCriminalDetails", "Pending criminal case details");
  need(!d.dismissedMisconduct, "dismissedMisconduct", "Dismissed for misconduct question");
  need(d.dismissedMisconduct === "yes" && !d.dismissedDetails, "dismissedDetails", "Dismissal details");
  need(!d.pendingDisciplinary, "pendingDisciplinary", "Pending disciplinary case question");
  need(d.pendingDisciplinary === "yes" && !d.pendingDisciplinaryDetails, "pendingDisciplinaryDetails", "Disciplinary case details");
  need(!d.resignedPendingDisciplinary, "resignedPendingDisciplinary", "Resigned pending disciplinary question");
  need(!d.dischargedIllHealth, "dischargedIllHealth", "Discharged on ill-health question");
  need(!d.businessWithState, "businessWithState", "Business with the State question");
  need(d.businessWithState === "yes" && !d.businessDetails, "businessDetails", "Business with the State details");
  need(!d.relinquishBusiness, "relinquishBusiness", "Relinquish business interests question");
  need(!d.yearsPrivate && !d.yearsPublic, "yearsPrivate", "Years of experience");
  need(!d.preferredLanguage, "preferredLanguage", "Preferred language");
  need(!d.contactMethod, "contactMethod", "Method for correspondence");
  need(!d.contactDetails, "contactDetails", "Contact details");
  need(d.languages.length === 0, "languages", "Language proficiency");
  need(d.languages.some((l) => !l.speak || !l.writeRead), "languages", "Language levels (good / fair / poor)");
  need(d.qualifications.length === 0, "qualifications", "Qualifications");
  need(!d.reappointmentCondition, "reappointmentCondition", "Re-appointment condition question");
  need(d.references.length === 0, "references", "References");
  return m;
}

export const z83 = { schema, empty, normalize, prefill, merge, missing, clientOnly, dobFromId, genderFromId, citizenFromId };
