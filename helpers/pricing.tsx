// Single source of truth for packages, add-ons and prices.
// Used by the frontend (display) AND the backend (the server always recomputes totals).

export type PackageId =
  | "makeover"
  | "application_pack"
  | "premium"
  | "government"
  | "first_job";

export type AddonId = "extra_letter" | "extra_z83" | "rush";

export interface PackageInfo {
  id: PackageId;
  name: string;
  tagline: string;
  launchPrice: number;
  regularPrice: number;
  turnaround: string;
  features: string[];
  popular?: boolean;
  specialist?: boolean;
}

export interface AddonInfo {
  id: AddonId;
  name: string;
  description: string;
  price: number;
  /** Extra Z83 can be ordered more than once. */
  allowQuantity?: boolean;
}

const packages: PackageInfo[] = [
  {
    id: "makeover",
    name: "CV Makeover",
    tagline: "You have a CV, but it isn't getting replies.",
    launchPrice: 150,
    regularPrice: 200,
    turnaround: "12 hours",
    features: [
      "Full rewrite of your existing CV",
      "Clean, ATS-friendly layout that screening software can read",
      "Duties turned into achievements",
      "Skills and keywords for your field",
      "Word + PDF, 1 free revision",
    ],
  },
  {
    id: "application_pack",
    name: "Job Application Pack",
    tagline: "You've found a job you really want.",
    launchPrice: 300,
    regularPrice: 400,
    turnaround: "12 hours",
    popular: true,
    features: [
      "Everything in CV Makeover",
      "A cover letter tailored to one specific job ad",
      "Reusable cover letter template for every new job",
      "CV matched to the keywords in that ad",
      "Ready-to-send email wording",
    ],
  },
  {
    id: "premium",
    name: "Premium Pack",
    tagline: "For competitive roles, promotions and career changes.",
    launchPrice: 600,
    regularPrice: 700,
    turnaround: "12 hours",
    features: [
      "Everything in Job Application Pack",
      "LinkedIn profile rewrite: headline, About and experience",
      "Interview prep sheet: 12 likely questions for your role",
      "Model answers built from your own real experience",
      "Smart questions to ask the panel",
    ],
  },
  {
    id: "government",
    name: "Government Jobs Pack",
    tagline: "Z83 + CV for public service posts.",
    launchPrice: 250,
    regularPrice: 300,
    turnaround: "12 hours",
    specialist: true,
    features: [
      "Current Z83 completed in full for one post, ready for you to check and sign",
      "Government-style CV matched to the advert's requirements and duties",
      "Checklist of exactly what the advert asks you to attach",
      "Step-by-step guide to submitting before the closing date",
    ],
  },
  {
    id: "first_job",
    name: "First Job Starter",
    tagline: "For matrics, students and graduates.",
    launchPrice: 150,
    regularPrice: 150,
    turnaround: "12 hours",
    specialist: true,
    features: [
      "A CV built from scratch: no old CV needed",
      "Tell us your story by WhatsApp chat or voice notes",
      "Matric results, studies, volunteering and part-time work shown properly",
      "Reusable cover letter template for learnerships and internships",
    ],
  },
];

const addons: AddonInfo[] = [
  {
    id: "extra_letter",
    name: "Extra tailored cover letter",
    description: "A new letter written for another job ad",
    price: 80,
  },
  {
    id: "extra_z83",
    name: "Extra Z83",
    description: "Your Z83 completed for another government post",
    price: 60,
    allowQuantity: true,
  },
  // Express delivery ("rush") retired: every package is now delivered in less than 12 hours.
  // The "rush" id stays valid in AddonId so older app versions and old orders keep working.
];

/** New Year (launch) prices apply to orders placed up to the end of 31 January 2027 (SAST). */
const LAUNCH_ENDS_AT = new Date("2027-01-31T23:59:59+02:00");

export type AddonSelection = Partial<Record<AddonId, number>>;

export interface PriceBreakdown {
  packagePrice: number;
  lines: { label: string; amount: number }[];
  total: number;
  deposit: number;
  balance: number;
  isLaunchPrice: boolean;
}

function isLaunchActive(at: Date = new Date()) {
  return at.getTime() <= LAUNCH_ENDS_AT.getTime();
}

function getPackage(id: PackageId): PackageInfo {
  const p = packages.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown package: ${id}`);
  return p;
}

function currentPrice(p: PackageInfo, at: Date = new Date()) {
  return isLaunchActive(at) ? p.launchPrice : p.regularPrice;
}

function computeTotals(
  packageId: PackageId,
  selection: AddonSelection,
  at: Date = new Date(),
  /** Discounts as positive amounts, e.g. [{ label: "Referral discount", amount: 25 }]. */
  discounts: { label: string; amount: number }[] = [],
): PriceBreakdown {
  const pkg = getPackage(packageId);
  const packagePrice = currentPrice(pkg, at);
  const lines: { label: string; amount: number }[] = [
    { label: pkg.name, amount: packagePrice },
  ];
  for (const addon of addons) {
    const raw = selection[addon.id] ?? 0;
    const qty = addon.allowQuantity
      ? Math.max(0, Math.min(10, Math.floor(raw)))
      : raw > 0
        ? 1
        : 0;
    if (qty > 0) {
      lines.push({
        label: qty > 1 ? `${addon.name} × ${qty}` : addon.name,
        amount: addon.price * qty,
      });
    }
  }
  const gross = lines.reduce((t, l) => t + l.amount, 0);
  let remaining = gross;
  for (const d of discounts) {
    const amt = Math.max(0, Math.min(Math.floor(d.amount), remaining));
    if (amt > 0) {
      lines.push({ label: d.label, amount: -amt });
      remaining -= amt;
    }
  }
  const total = remaining;
  const deposit = Math.ceil(total / 2);
  return {
    packagePrice,
    lines,
    total,
    deposit,
    balance: total - deposit,
    isLaunchPrice: isLaunchActive(at),
  };
}

/** Turnaround when the Express add-on is chosen. */
const expressTurnaround = "3–6 hours";

/** True for the Express add-on's price line, including older orders saved as "24-hour rush". */
function isExpressLine(label: string) {
  return label.startsWith("Express delivery") || label.startsWith("24-hour");
}

function formatRand(amount: number) {
  return `R${amount.toLocaleString("en-ZA").replace(/ /g, " ")}`;
}

export const pricing = {
  packages,
  addons,
  launchEndsLabel: "31 January 2027",
  /** Short form for tight spaces such as social posts. */
  launchEndsShort: "31 January",
  /** Headline turnaround: every package is delivered within this time. */
  fastestTurnaround: "12 hours",
  expressTurnaround,
  isExpressLine,
  /** New client using a friend's order number gets this off their first order. */
  referralFriendDiscount: 25,
  /** The friend who referred them earns this credit once the new client pays a deposit. */
  referralReward: 25,
  leadSources: ["Facebook", "Instagram", "TikTok", "WhatsApp", "Google", "A friend told me", "Other"] as const,
  isLaunchActive,
  getPackage,
  currentPrice,
  computeTotals,
  formatRand,
};