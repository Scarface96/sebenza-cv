import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { documentKinds } from "../../helpers/documentKinds";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./document_save_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    let moved = false;
    const row = await db.transaction().execute(async (trx) => {
      const current = await trx.selectFrom("orderDocuments").selectAll().where("id", "=", input.id).forUpdate().executeTakeFirst();
      if (!current) throw Object.assign(new Error("Document not found"), { status: 404 });
      const body = input.body ?? current.body;
      const sharing = input.status === "shared";
      if (sharing && documentKinds.kinds[current.kind].internal) {
        throw Object.assign(new Error("This is an internal note and can't be sent to the client."), { status: 400 });
      }
      if (sharing && current.kind !== "z83") {
        if (!body.trim()) throw Object.assign(new Error("The document is empty."), { status: 400 });
        if (documentKinds.hasPlaceholders(body)) {
          throw Object.assign(new Error("Fill in every [ASK CLIENT] gap before sending this to the client."), { status: 400 });
        }
      }
      const updated = await trx
        .updateTable("orderDocuments")
        .set({
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.body !== undefined ? { body: input.body } : {}),
          ...(input.z83 !== undefined ? { z83: input.z83 } : {}),
          ...(input.aiNotes !== undefined ? { aiNotes: input.aiNotes || null } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(sharing ? { sharedAt: new Date(), approvedAt: null } : {}),
          ...(input.status === "draft" ? { approvedAt: null } : {}),
          updatedAt: new Date(),
        })
        .where("id", "=", input.id)
        .returningAll()
        .executeTakeFirstOrThrow();

      if (sharing) {
        const order = await trx.selectFrom("orders").select(["id", "status"]).where("id", "=", current.orderId).forUpdate().executeTakeFirst();
        if (order && (order.status === "deposit_paid" || order.status === "in_progress")) {
          await trx.updateTable("orders").set({ status: "draft_sent", updatedAt: new Date() }).where("id", "=", order.id).execute();
          await trx.insertInto("orderEvents").values({ orderId: order.id, status: "draft_sent", note: "Documents shared in the app" }).execute();
          moved = true;
        }
      }
      return updated;
    });
    return new Response(
      superjson.stringify({ document: { ...row, z83: row.z83 ? z83.normalize(row.z83) : null }, orderMovedToDraftSent: moved } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/document_save failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Couldn't save" }), { status });
  }
}