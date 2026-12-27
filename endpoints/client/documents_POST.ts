import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { clientOrder } from "../../helpers/clientOrder";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./documents_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await clientOrder(input.reference, input.phone);
    if (!order) return json({ error: "We couldn't find that order." }, 404);
    const rows = await db
      .selectFrom("orderDocuments")
      .select(["id", "kind", "title", "body", "z83", "status", "clientFeedback", "sharedAt", "approvedAt"])
      .where("orderId", "=", order.id)
      .where("status", "<>", "draft")
      .where("kind", "<>", "job_ad_analysis")
      .orderBy("sharedAt", "asc")
      .execute();
    return json({
      documents: rows.map((r) => ({ ...r, title: r.title.split(" · ")[0], z83: r.z83 ? z83.normalize(r.z83) : null })),
    } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Check your details." }, 400);
    console.error("client/documents failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}