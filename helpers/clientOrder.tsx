// Server-only: find an order for a client who proves it with order number + cellphone.
import { db } from "./db";
import { phone } from "./phone";
import { orderQuote } from "./orderQuote";

export async function clientOrder(reference: string, cellphone: string) {
  const order = await db
    .selectFrom("orders")
    .select(["id", "reference", "fullName", "phone", "email", "package", "status", "targetJob", "closingDate", "postReference", "dataErased"])
    .where("reference", "=", orderQuote.normalizeCode(reference))
    .executeTakeFirst();
  if (!order || order.dataErased || !phone.matches(order.phone, cellphone)) return null;
  return order;
}