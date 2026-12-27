import { pricing, PackageId } from "./pricing";
import type { IntakeAnswers } from "../endpoints/intake/submit_POST.schema";

interface BriefOrder {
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
}

const deliverables: Record<PackageId, string[]> = {
  makeover: ["An ATS-friendly CV (maximum 2 pages)."],
  application_pack: [
    "An ATS-friendly CV (maximum 2 pages), tailored to the job ad below.",
    "A cover letter (under 350 words) tailored to the job ad.",
    "A reusable cover letter template with [square-bracket] blanks the client fills in for future jobs.",
    "A short application email: subject line and body.",
  ],
  premium: [
    "An ATS-friendly CV (maximum 2 pages), tailored to the job ad below.",
    "A cover letter (under 350 words) tailored to the job ad, plus a reusable template version.",
    "A short application email: subject line and body.",
    "LinkedIn: a headline (under 220 characters), an About section (under 2,000 characters) and rewritten experience entries.",
    "An interview prep sheet: the 12 questions most likely for this role, each with a model answer in STAR format (Situation, Task, Action, Result) built ONLY from the client's real experience, plus 3 good questions to ask the panel.",
  ],
  government: [
    "A Z83 helper sheet: for every Z83 section, the exact text to enter, taken from the information below. Mark anything not provided as [ASK CLIENT]. Do not answer the declaration questions (criminal record, dismissal, disciplinary, re-employment) for the client: list them as [CLIENT MUST ANSWER].",
    "A government-style CV (maximum 3 pages) matched to the advert's requirements, duties and competencies.",
    "A checklist of every document the advert asks the client to attach.",
  ],
  first_job: [
    "An entry-level, ATS-friendly CV (1 page) built from education, school leadership, volunteering and part-time work.",
    "A reusable cover letter template for learnerships, internships and entry-level jobs, with [square-bracket] blanks.",
  ],
};

function line(label: string, value?: string | null) {
  return value && value.trim() ? `${label}: ${value.trim()}\n` : "";
}

/** Builds a copy-paste brief for an AI writing tool from an order and its intake answers. */
export function aiBrief(order: BriefOrder, a: IntakeAnswers): string {
  const pkg = pricing.getPackage(order.package);
  const rush = order.priceLines.some((l) => pricing.isExpressLine(l.label));
  let s = "";
  s += `You are an expert South African CV writer. Prepare documents for a client of Sebenza CV (order ${order.reference}, ${pkg.name}${rush ? ", EXPRESS" : ""}).\n\n`;
  s += "RULES\n";
  s += "1. Use ONLY the facts below. Never invent employers, dates, qualifications, numbers, skills or achievements.\n";
  s += "2. Turn duties into achievements where the facts allow. If a strong line needs a number the client didn't give, write [ASK CLIENT: what number?] instead of guessing.\n";
  s += "3. South African English (UK spelling). Plain, confident, professional tone; no clichés like \"hard-working team player\".\n";
  s += "4. ATS-friendly: one column, standard headings (Profile, Experience, Education, Skills, References), no tables, text boxes, icons or photos. Reverse chronological order.\n";
  s += "5. Leave out ID number, date of birth, marital status, religion and photo from the CV unless the job advert asks for them.\n";
  s += "6. Use keywords from the job ad naturally where they truthfully match the client's experience.\n";
  s += "7. Finish with a list titled QUESTIONS FOR THE CLIENT covering every gap or [ASK CLIENT] item.\n\n";

  s += "DELIVERABLES\n";
  deliverables[order.package].forEach((d, i) => (s += `${i + 1}. ${d}\n`));
  s += "\n";

  s += "TARGET JOB\n";
  s += line("Applying for", order.targetJob);
  s += line("Other roles of interest", a.targetRoles);
  s += line("Department", a.govDepartment);
  s += line("Post name", a.govPostName);
  s += line("Post reference number", order.postReference);
  s += line("Closing date", order.closingDate);
  s += order.jobAd ? `Job ad:\n${order.jobAd.trim()}\n` : "Job ad: not pasted (check uploaded files).\n";
  s += "\n";

  s += "CLIENT\n";
  s += line("Name", order.fullName);
  s += line("Cellphone", order.phone ? `+${order.phone}` : "");
  s += line("Email", order.email);
  s += line("Location", a.location);
  s += line("Languages", a.languages);
  s += line("Driver's licence", a.driversLicence);
  s += line("LinkedIn", a.linkedin);
  if (order.package === "government") s += line("ID number (Z83 only, never on the CV)", a.idNumber);
  s += "\n";

  s += "EDUCATION\n";
  const edu = a.education.filter((e) => e.institution || e.qualification);
  if (edu.length === 0) s += "None given.\n";
  edu.forEach((e) => (s += `- ${[e.qualification, e.institution, e.year, e.status].filter(Boolean).join(" | ")}\n`));
  s += "\n";

  s += "WORK EXPERIENCE (most recent first)\n";
  const work = a.work.filter((w) => w.title || w.employer);
  if (work.length === 0) s += "None given.\n";
  work.forEach((w) => {
    s += `- ${[w.title, w.employer, w.place].filter(Boolean).join(", ")} (${w.start || "?"} to ${w.end || "?"})\n`;
    if (w.details.trim()) s += `  What they did / achieved: ${w.details.trim().replace(/\n+/g, " ")}\n`;
  });
  s += "\n";

  if (a.extras.trim()) s += `VOLUNTEERING, LEADERSHIP, PROJECTS, SPORT\n${a.extras.trim()}\n\n`;
  if (a.skills.trim()) s += `SKILLS\n${a.skills.trim()}\n\n`;
  if (order.experienceSummary?.trim()) s += `FROM THE ORDER FORM\n${order.experienceSummary.trim()}\n\n`;
  if (a.goals.trim()) s += `CAREER GOALS\n${a.goals.trim()}\n\n`;

  s += "REFERENCES\n";
  const refs = a.references.filter((r) => r.name);
  if (refs.length === 0) s += "None given: write \"Available on request\".\n";
  refs.forEach((r) => (s += `- ${[r.name, r.role, r.organisation, r.phone].filter(Boolean).join(", ")}\n`));
  s += "\n";

  if (a.notes.trim()) s += `CLIENT NOTES\n${a.notes.trim()}\n\n`;
  s += "Uploaded files (old CV, certificates, job ad) are attached separately. Use them only to confirm or add facts.\n";
  return s;
}
