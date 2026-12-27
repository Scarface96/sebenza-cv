import { z } from "zod";
import superjson from "superjson";
import type { Selectable } from "kysely";
import { OrderStatusArrayValues, type Orders } from "../../helpers/schema";

export const schema = z.object({
  status: z.union([z.literal("all"), z.literal("open"), z.enum(OrderStatusArrayValues)]).default("open"),
  search: z.string().trim().max(80).optional(),
});

export type InputType = z.input<typeof schema>;

export type AdminOrder = Omit<Selectable<Orders>, "clientIp" | "priceLines" | "addons"> & {
  priceLines: { label: string; amount: number }[];
  referredByReference: string | null;
  hasIntake: boolean;
};

export type AdminStats = {
  ordersThisWeek: number;
  openOrders: number;
  awaitingDeposit: number;
  receivedThisMonth: number;
  receivedAllTime: number;
  outstanding: number;
  /** Orders in the last 30 days by "how did you hear about us". */
  sources: { source: string; orders: number }[];
};

export type OutputType = { orders: AdminOrder[]; stats: AdminStats };

export const getAdminOrders = async (input: InputType, init?: RequestInit): Promise<OutputType> => {
  const v = schema.parse(input);
  const params = new URLSearchParams({ status: v.status });
  if (v.search) params.set("search", v.search);
  const result = await fetch(`/_api/admin/orders?${params.toString()}`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};