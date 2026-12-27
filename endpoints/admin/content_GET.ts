import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { OutputType } from "./content_GET.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const [reviews, showcase] = await Promise.all([
      db
        .selectFrom("reviews")
        .leftJoin("orders", "orders.id", "reviews.orderId")
        .selectAll("reviews")
        .select("orders.reference as orderReference")
        .orderBy("reviews.createdAt", "desc")
        .limit(200)
        .execute(),
      db.selectFrom("showcaseItems").selectAll().orderBy("sortOrder", "asc").orderBy("createdAt", "desc").execute(),
    ]);
    return new Response(superjson.stringify({ reviews, showcase } satisfies OutputType), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    if (status >= 500) console.error("admin/content failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}