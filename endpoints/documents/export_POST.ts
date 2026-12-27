import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { clientOrder } from "../../helpers/clientOrder";
import { documentExport } from "../../helpers/documentExport";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./export_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const doc = await db
      .selectFrom("orderDocuments")
      .innerJoin("orders", "orders.id", "orderDocuments.orderId")
      .select([
        "orderDocuments.id",
        "orderDocuments.orderId",
        "orderDocuments.kind",
        "orderDocuments.title",
        "orderDocuments.body",
        "orderDocuments.z83",
        "orderDocuments.status",
        "orders.fullName",
      ])
      .where("orderDocuments.id", "=", input.documentId)
      .executeTakeFirst();
    if (!doc) return json({ error: "Document not found" }, 404);

    if (input.reference && input.phone) {
      const order = await clientOrder(input.reference, input.phone);
      if (!order || order.id !== doc.orderId || doc.status === "draft" || doc.kind === "job_ad_analysis") {
        return json({ error: "Document not found" }, 404);
      }
    } else {
      await requireAdmin(request);
    }

    const out = await documentExport.exportDocument({
      title: doc.title,
      body: doc.body,
      kind: doc.kind,
      z83: doc.z83 ? z83.normalize(doc.z83) : null,
      clientName: doc.fullName,
      format: doc.kind === "z83" ? "pdf" : input.format,
      origin: new URL(request.url).origin,
    });
    return json(out satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
    const status = (error as { status?: number }).status;
    if (status) return json({ error: error instanceof Error ? error.message : "Not allowed" }, status);
    console.error("documents/export failed", error);
    return json({ error: error instanceof Error ? error.message : "Couldn't create the file" }, 500);
  }
}