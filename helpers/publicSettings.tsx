// Server-only: the business settings that clients are allowed to see.
import { db } from "./db";
import type { PublicSettings } from "../endpoints/settings/public_GET.schema";

export async function publicSettings(): Promise<PublicSettings> {
  return db
    .selectFrom("businessSettings")
    .select([
      "whatsappNumber",
      "businessEmail",
      "bankName",
      "accountHolder",
      "accountNumber",
      "branchCode",
      "paymentLink",
      "paymentLinkLabel",
      "cashSendNumber",
    ])
    .where("id", "=", 1)
    .executeTakeFirstOrThrow();
}