import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { clientOrder } from "../../helpers/clientOrder";
import { notifyOwner } from "../../helpers/notifyOwner";
import { documentKinds } from "../../helpers/documentKinds";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./document_respond_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await clientOrder(input.reference, input.phone);
    if (!order) return json({ error: "We couldn't find that order." }, 404);
    const doc = await db
      .selectFrom("orderDocuments")
      .selectAll()
      .where("id", "=", input.documentId)
      .where("orderId", "=", order.id)
      .executeTakeFirst();
    if (!doc || doc.status === "draft" || doc.kind === "job_ad_analysis") return json({ error: "Document not found." }, 404);
    if (order.status === "completed" && input.action !== "save" && doc.status === "approved") {
      return json({ error: "This document is already approved." }, 400);
    }

    let z83Data = doc.z83 ? z83.normalize(doc.z83) : null;
    if (doc.kind === "z83" && input.z83) z83Data = input.z83;

    if (input.action === "approve" && doc.kind === "z83" && z83Data) {
      const gaps = z83.missing(z83Data);
      if (gaps.length) {
        return json({ error: `Please answer every question first. Still open: ${gaps.slice(0, 4).map((g) => g.label).join(", ")}${gaps.length > 4 ? "…" : ""}` }, 400);
      }
    }
    if (input.action === "request_changes" && !input.feedback) {
      return json({ error: "Tell us what you'd like changed." }, 400);
    }

    const now = new Date();
    const row = await db
      .updateTable("orderDocuments")
      .set({
        ...(doc.kind === "z83" && input.z83 ? { z83: input.z83 } : {}),
        ...(input.action === "approve" ? { status: "approved" as const, approvedAt: now, clientFeedback: input.feedback || null } : {}),
        ...(input.action === "request_changes" ? { status: "changes_requested" as const, approvedAt: null, clientFeedback: input.feedback } : {}),
        updatedAt: now,
      })
      .where("id", "=", doc.id)
      .returning(["id", "kind", "title", "body", "z83", "status", "clientFeedback", "sharedAt", "approvedAt"])
      .executeTakeFirstOrThrow();

    if (input.action !== "save") {
      await notifyOwner({
        subject:
          input.action === "approve"
            ? `${order.reference}: ${order.fullName} approved the ${documentKinds.label(doc.kind)}`
            : `${order.reference}: ${order.fullName} wants changes to the ${documentKinds.label(doc.kind)}`,
        lines: [
          `Order ${order.reference} (${order.fullName})`,
          `${documentKinds.label(doc.kind)}: ${input.action === "approve" ? "approved" : "changes requested"}`,
          input.feedback ? `Client's note: ${input.feedback}` : "",
        ],
      });
    }
    return json({ document: { ...row, title: row.title.split(" · ")[0], z83: row.z83 ? z83.normalize(row.z83) : null } } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Please check your answers." }, 400);
    console.error("client/document_respond failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}