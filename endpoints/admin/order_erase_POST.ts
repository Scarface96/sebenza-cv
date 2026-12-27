import superjson from "superjson";
import { remove } from "@floot/storage";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./order_erase_POST.schema";

/** POPIA deletion request: removes the client's personal details, keeps an anonymous money record. */
export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const intake = await db.selectFrom("intakes").select("files").where("orderId", "=", input.id).executeTakeFirst();
    if (intake) {
      for (const f of intake.files as { key: string }[]) {
        const r = await remove({ visibility: "private", filename: f.key });
        if (!r.ok) console.error("erase: could not remove file", f.key, r.error);
      }
    }
    await db.transaction().execute(async (trx) => {
      await trx
        .updateTable("orders")
        .set({
          fullName: "Erased client",
          phone: "",
          email: null,
          targetJob: "(erased)",
          experienceSummary: null,
          jobAd: null,
          closingDate: null,
          postReference: null,
          squadNames: null,
          adminNotes: null,
          clientIp: null,
          dataErased: true,
          updatedAt: new Date(),
        })
        .where("id", "=", input.id)
        .execute();
      await trx.deleteFrom("reviews").where("orderId", "=", input.id).execute();
      await trx.deleteFrom("intakes").where("orderId", "=", input.id).execute();
      await trx.deleteFrom("orderDocuments").where("orderId", "=", input.id).execute();
    });
    return new Response(superjson.stringify({ ok: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/order_erase failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}