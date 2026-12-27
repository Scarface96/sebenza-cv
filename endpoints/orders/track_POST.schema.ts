import { z } from "zod";
import superjson from "superjson";
import type { OrderStatus, PackageId } from "../../helpers/schema";
import type { PublicSettings } from "../settings/public_GET.schema";

export const schema = z.object({
  reference: z.string().trim().min(4, "Enter your order number").max(20),
  phone: z.string().trim().min(9, "Enter the cellphone number you ordered with").max(20),
});

export type InputType = z.infer<typeof schema>;

export type TrackedOrder = {
  reference: string;
  fullName: string;
  package: PackageId;
  status: OrderStatus;
  lines: { label: string; amount: number }[];
  total: number;
  deposit: number;
  amountPaid: number;
  createdAt: Date;
  events: { status: OrderStatus; createdAt: Date }[];
};

export type OutputType = {
  order: TrackedOrder;
  settings: PublicSettings;
  review: { canReview: boolean; submitted: boolean };
  referral: { code: string; paidReferrals: number; creditAvailable: number };
};

export const postTrackOrder = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/orders/track`, {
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