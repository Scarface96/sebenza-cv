// Server-only: keeps the privacy promise "documents are deleted 30 days after delivery".
// Deletes intake answers + uploaded files for orders completed or cancelled more than 30 days ago.
// Runs opportunistically (new orders, owner dashboard), so it needs no paid scheduled job. Never throws.
import { sql } from "kysely";
import { remove } from "@floot/storage";
import { db } from "./db";

export async function purgeOldIntakes() {
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const due = await db
      .selectFrom("intakes")
      .innerJoin("orders", "orders.id", "intakes.orderId")
      .select(["intakes.id", "intakes.files"])
      .where("orders.status", "in", ["completed", "cancelled"])
      .where(
        sql<boolean>`exists (select 1 from order_events e where e.order_id = orders.id and e.status = orders.status and e.created_at < ${cutoff})`,
      )
      .limit(20)
      .execute();
    for (const row of due) {
      for (const f of row.files as { key: string }[]) {
        const r = await remove({ visibility: "private", filename: f.key });
        if (!r.ok) console.error("purgeOldIntakes: remove failed", f.key, r.error);
      }
      await db.deleteFrom("intakes").where("id", "=", row.id).execute();
    }
    if (due.length) console.log(`purgeOldIntakes: deleted ${due.length} intake(s)`);
    // Delivered documents follow the same 30-day rule.
    const docs = await db
      .deleteFrom("orderDocuments")
      .where(
        "orderId",
        "in",
        db
          .selectFrom("orders")
          .select("orders.id")
          .where("orders.status", "in", ["completed", "cancelled"])
          .where(
            sql<boolean>`exists (select 1 from order_events e where e.order_id = orders.id and e.status = orders.status and e.created_at < ${cutoff})`,
          ),
      )
      .executeTakeFirst();
    if (Number(docs.numDeletedRows) > 0) console.log(`purgeOldIntakes: deleted ${docs.numDeletedRows} document(s)`);
  } catch (e) {
    console.error("purgeOldIntakes failed", e);
  }
}