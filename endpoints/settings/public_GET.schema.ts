import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({});

export type PublicSettings = {
  whatsappNumber: string;
  businessEmail: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchCode: string;
  /** e.g. an Ozow.ME, Yoco or Payfast payment link for card / Instant EFT. */
  paymentLink: string;
  paymentLinkLabel: string;
  /** Cellphone number for bank cash-send / eWallet payments. */
  cashSendNumber: string;
};

export type OutputType = { settings: PublicSettings };

export const getPublicSettings = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/settings/public`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};