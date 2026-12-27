// Server-only: builds the final price for an order, including referral discounts and earned credit.
import { db } from "./db";
import { pricing, PackageId, AddonSelection } from "./pricing";
import { phone as phoneUtil } from "./phone";

const PAID: ("deposit_paid" | "in_progress" | "draft_sent" | "completed")[] = [
  "deposit_paid",
  "in_progress",
  "draft_sent",
  "completed",
];

export interface QuoteResult {
  lines: { label: string; amount: number }[];
  total: number;
  deposit: number;
  balance: number;
  isLaunchPrice: boolean;
  referrerOrderId: number | null;
  referralDiscount: number;
  creditUsed: number;
  messages: string[];
}

function normalizeCode(code: string) {
  let c = code.toUpperCase().replace(/\s+/g, "");
  if (!c.startsWith("SCV-")) c = "SCV-" + c.replace(/^SCV/, "");
  return c;
}

/** Referral credit a phone number has earned and not yet used. */
async function availableCredit(normalizedPhone: string): Promise<{ earned: number; used: number; available: number; paidReferrals: number }> {
  const own = await db
    .selectFrom("orders")
    .select(["id", "referralCreditUsed", "status"])
    .where("phone", "=", normalizedPhone)
    .execute();
  if (own.length === 0) return { earned: 0, used: 0, available: 0, paidReferrals: 0 };
  const ids = own.map((o) => o.id);
  const refs = await db
    .selectFrom("orders")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("referredByOrderId", "in", ids)
    .where("status", "in", PAID)
    .where("phone", "<>", normalizedPhone)
    .executeTakeFirstOrThrow();
  const paidReferrals = Number(refs.n);
  const earned = paidReferrals * pricing.referralReward;
  const used = own.filter((o) => o.status !== "cancelled").reduce((t, o) => t + o.referralCreditUsed, 0);
  return { earned, used, available: Math.max(0, earned - used), paidReferrals };
}

async function quote(input: {
  packageId: PackageId;
  addons: AddonSelection;
  phone: string;
  referralCode?: string;
}): Promise<QuoteResult> {
  const normalizedPhone = phoneUtil.normalize(input.phone);
  const messages: string[] = [];
  const discounts: { label: string; amount: number }[] = [];
  let referrerOrderId: number | null = null;
  let referralDiscount = 0;
  let creditUsed = 0;

  const priorOrders = normalizedPhone
    ? await db
        .selectFrom("orders")
        .select((eb) => eb.fn.countAll<string>().as("n"))
        .where("phone", "=", normalizedPhone)
        .where("status", "<>", "cancelled")
        .executeTakeFirstOrThrow()
    : { n: "0" };
  const isReturning = Number(priorOrders.n) > 0;

  if (input.referralCode && input.referralCode.trim()) {
    const code = normalizeCode(input.referralCode);
    const ref = await db
      .selectFrom("orders")
      .select(["id", "phone", "dataErased", "status"])
      .where("reference", "=", code)
      .executeTakeFirst();
    if (!ref || ref.dataErased || ref.status === "cancelled") {
      messages.push("We couldn't find that friend's order number, so no referral discount was added.");
    } else if (normalizedPhone && phoneUtil.matches(ref.phone, normalizedPhone)) {
      messages.push("You can't use your own order number as a referral code.");
    } else if (isReturning) {
      messages.push("Referral discounts are for first orders. Welcome back!");
    } else {
      referrerOrderId = ref.id;
      referralDiscount = pricing.referralFriendDiscount;
      discounts.push({ label: "Friend referral discount", amount: referralDiscount });
    }
  }

  if (normalizedPhone && isReturning) {
    const credit = await availableCredit(normalizedPhone);
    if (credit.available > 0) {
      discounts.push({ label: "Your referral reward", amount: credit.available });
    }
  }

  const totals = pricing.computeTotals(input.packageId, input.addons, new Date(), discounts);
  const creditLine = totals.lines.find((l) => l.label === "Your referral reward");
  creditUsed = creditLine ? -creditLine.amount : 0;
  const refLine = totals.lines.find((l) => l.label === "Friend referral discount");
  referralDiscount = refLine ? -refLine.amount : 0;
  if (creditUsed > 0) messages.push(`Your referral reward of ${pricing.formatRand(creditUsed)} has been applied. Thank you for spreading the word!`);
  if (referralDiscount > 0) messages.push(`Friend referral: ${pricing.formatRand(referralDiscount)} off your first order.`);

  return {
    lines: totals.lines,
    total: totals.total,
    deposit: totals.deposit,
    balance: totals.balance,
    isLaunchPrice: totals.isLaunchPrice,
    referrerOrderId: referralDiscount > 0 ? referrerOrderId : null,
    referralDiscount,
    creditUsed,
    messages,
  };
}

export const orderQuote = { quote, availableCredit, normalizeCode };