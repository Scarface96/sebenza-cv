import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./order_update_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));

    await db.transaction().execute(async (trx) => {
      const current = await trx
        .selectFrom("orders")
        .select(["id", "status"])
        .where("id", "=", input.id)
        .forUpdate()
        .executeTakeFirst();
      if (!current) throw Object.assign(new Error("Order not found"), { status: 404 });

      await trx
        .updateTable("orders")
        .set({
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.amountPaid !== undefined ? { amountPaid: input.amountPaid } : {}),
          ...(input.adminNotes !== undefined ? { adminNotes: input.adminNotes || null } : {}),
          updatedAt: new Date(),
        })
        .where("id", "=", input.id)
        .execute();

      if (input.status && input.status !== current.status) {
        await trx.insertInto("orderEvents").values({ orderId: input.id, status: input.status }).execute();
      }
    });

    return new Response(superjson.stringify({ ok: true } satisfies OutputType), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/order_update failed", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Update failed" }),
      { status },
    );
  }
}