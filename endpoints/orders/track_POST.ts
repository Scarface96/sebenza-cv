import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { phone } from "../../helpers/phone";
import { orderQuote } from "../../helpers/orderQuote";
import { publicSettings } from "../../helpers/publicSettings";
import { schema, OutputType } from "./track_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const NOT_FOUND = "We couldn't find an order with that number and cellphone number. Check both and try again.";

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    let ref = input.reference.toUpperCase().replace(/\s+/g, "");
    if (!ref.startsWith("SCV-")) ref = "SCV-" + ref.replace(/^SCV/, "");

    const order = await db
      .selectFrom("orders")
      .select([
        "id",
        "reference",
        "fullName",
        "phone",
        "package",
        "status",
        "priceLines",
        "total",
        "deposit",
        "amountPaid",
        "createdAt",
        "dataErased",
      ])
      .where("reference", "=", ref)
      .executeTakeFirst();

    if (!order || order.dataErased || !phone.matches(order.phone, input.phone)) {
      return json({ error: NOT_FOUND }, 404);
    }

    const [events, settings, existingReview, credit] = await Promise.all([
      db
        .selectFrom("orderEvents")
        .select(["status", "createdAt"])
        .where("orderId", "=", order.id)
        .orderBy("createdAt", "asc")
        .execute(),
      publicSettings(),
      db.selectFrom("reviews").select("id").where("orderId", "=", order.id).executeTakeFirst(),
      orderQuote.availableCredit(order.phone),
    ]);

    return json({
      order: {
        reference: order.reference,
        fullName: order.fullName,
        package: order.package,
        status: order.status,
        lines: order.priceLines as { label: string; amount: number }[],
        total: order.total,
        deposit: order.deposit,
        amountPaid: order.amountPaid,
        createdAt: order.createdAt,
        events,
      },
      settings,
      review: { canReview: order.status === "completed" && !existingReview, submitted: !!existingReview },
      referral: { code: order.reference, paidReferrals: credit.paidReferrals, creditAvailable: credit.available },
    } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return json({ error: error.issues[0]?.message ?? "Please check your details." }, 400);
    }
    console.error("orders/track failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}