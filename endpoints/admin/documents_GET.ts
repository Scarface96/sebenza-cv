import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./documents_GET.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const { orderId } = schema.parse({ orderId: new URL(request.url).searchParams.get("orderId") });
    const [order, intake, rows, credits] = await Promise.all([
      db
        .selectFrom("orders")
        .select(["id", "reference", "fullName", "phone", "package", "status", "targetJob", "jobAd", "closingDate", "postReference", "dataErased"])
        .where("id", "=", orderId)
        .executeTakeFirst(),
      db.selectFrom("intakes").select("files").where("orderId", "=", orderId).executeTakeFirst(),
      db.selectFrom("orderDocuments").selectAll().where("orderId", "=", orderId).orderBy("createdAt", "asc").execute(),
      db
        .selectFrom("aiGenerations")
        .select((eb) => eb.fn.sum<string>("credits").as("total"))
        .where("orderId", "=", orderId)
        .executeTakeFirst(),
    ]);
    if (!order) throw Object.assign(new Error("Order not found"), { status: 404 });
    const { dataErased: _erased, ...orderInfo } = order;
    return new Response(
      superjson.stringify({
        order: { ...orderInfo, hasIntake: !!intake, intakeFiles: intake ? (intake.files as unknown[]).length : 0 },
        documents: rows.map((r) => ({ ...r, z83: r.z83 ? z83.normalize(r.z83) : null })),
        creditsUsed: Number(credits?.total ?? 0),
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/documents failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}