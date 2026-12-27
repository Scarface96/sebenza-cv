import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { phone } from "../../helpers/phone";
import { orderQuote } from "../../helpers/orderQuote";
import { schema, OutputType } from "./submit_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await db
      .selectFrom("orders")
      .select(["id", "phone", "status", "package", "dataErased"])
      .where("reference", "=", orderQuote.normalizeCode(input.reference))
      .executeTakeFirst();
    if (!order || order.dataErased || !phone.matches(order.phone, input.phone)) {
      return json({ error: "We couldn't find that order." }, 404);
    }
    if (order.status !== "completed") {
      return json({ error: "You can review us once your order is completed." }, 400);
    }
    try {
      await db
        .insertInto("reviews")
        .values({
          orderId: order.id,
          displayName: input.displayName,
          location: input.location || null,
          package: order.package,
          rating: input.rating,
          body: input.body,
          consentPublish: true,
          source: "website",
        })
        .execute();
    } catch (e) {
      if ((e as { code?: string }).code === "23505") {
        return json({ error: "You've already reviewed this order. Thank you!" }, 409);
      }
      throw e;
    }
    return json({ ok: true } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Please check your review." }, 400);
    console.error("reviews/submit failed", error);
    return json({ error: "Could not save your review. Please try again." }, 500);
  }
}