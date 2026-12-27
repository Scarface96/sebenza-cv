// Shared (frontend + backend): the document types the AI Studio produces, which packages include them,
// the AI models on offer, and document status labels.
import type { AiProvider, DocumentKind, DocumentStatus, PackageId } from "./schema";

interface KindInfo {
  label: string;
  description: string;
  /** Internal-only kinds are never shared with clients. */
  internal?: boolean;
  /** Structured form (Z83) instead of free text. */
  form?: boolean;
}

const kinds: Record<DocumentKind, KindInfo> = {
  cv: { label: "ATS-friendly CV", description: "One-column CV with keywords from the job ad." },
  cover_letter: { label: "Cover letter", description: "Tailored to one job ad, under 350 words." },
  z83: { label: "Z83 form", description: "The official DPSA Z83, typed in and ready to sign.", form: true },
  linkedin: { label: "LinkedIn profile", description: "Headline, About and experience." },
  interview_prep: { label: "Interview prep", description: "12 likely questions with STAR answers." },
  application_email: { label: "Application email", description: "Subject line and short email body." },
  gov_checklist: { label: "Gov checklist", description: "What to attach and how to submit." },
  job_ad_analysis: { label: "Job ad check", description: "Keywords, requirements, match score and scam check.", internal: true },
};

const order: DocumentKind[] = ["cv", "z83", "cover_letter", "application_email", "linkedin", "interview_prep", "gov_checklist", "job_ad_analysis"];

const packageKinds: Record<PackageId, DocumentKind[]> = {
  makeover: ["cv"],
  application_pack: ["cv", "cover_letter", "application_email"],
  premium: ["cv", "cover_letter", "application_email", "linkedin", "interview_prep"],
  government: ["z83", "cv", "gov_checklist"],
  first_job: ["cv", "cover_letter"],
};

interface ProviderInfo {
  id: AiProvider;
  label: string;
  model: string;
  note: string;
}

const providers: ProviderInfo[] = [
  { id: "claude", label: "Claude", model: "Claude Sonnet", note: "Most natural writing" },
  { id: "chatgpt", label: "ChatGPT", model: "GPT-6 Luna", note: "Fastest, lowest cost" },
  { id: "gemini", label: "Gemini", model: "Gemini 3.8 Flash", note: "Strong with long job ads" },
];

const statusLabels: Record<DocumentStatus, string> = {
  draft: "Draft",
  shared: "Sent to client",
  approved: "Approved",
  changes_requested: "Changes requested",
};

const clientStatusLabels: Record<DocumentStatus, string> = {
  draft: "Draft",
  shared: "Ready for you to check",
  approved: "Approved",
  changes_requested: "Changes requested",
};

const statusVariant: Record<DocumentStatus, "secondary" | "primary" | "success" | "warning"> = {
  draft: "secondary",
  shared: "primary",
  approved: "success",
  changes_requested: "warning",
};

function providerLabel(id: AiProvider | null | undefined) {
  return providers.find((p) => p.id === id)?.label ?? "Manual";
}

/** True while the text still has gaps the writer must fill before the client sees it. */
function hasPlaceholders(body: string) {
  return /\[(ASK CLIENT|CLIENT MUST ANSWER)/i.test(body);
}

export const documentKinds = {
  kinds,
  order,
  packageKinds,
  providers,
  statusLabels,
  clientStatusLabels,
  statusVariant,
  providerLabel,
  hasPlaceholders,
  label: (k: DocumentKind) => kinds[k].label,
};