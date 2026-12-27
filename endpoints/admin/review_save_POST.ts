import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./review_save_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.action === "status") {
      await db.updateTable("reviews").set({ status: input.status }).where("id", "=", input.id).execute();
    } else if (input.action === "delete") {
      await db.deleteFrom("reviews").where("id", "=", input.id).execute();
    } else {
      await db
        .insertInto("reviews")
        .values({
          displayName: input.displayName,
          location: input.location || null,
          package: input.package ?? null,
          rating: input.rating,
          body: input.body,
          consentPublish: true,
          source: input.source,
          status: "approved",
        })
        .execute();
    }
    return new Response(superjson.stringify({ ok: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(superjson.stringify({ error: error.issues[0]?.message ?? "Invalid" }), { status: 400 });
    }
    const status = (error as { status?: number }).status ?? 500;
    if (status >= 500) console.error("admin/review_save failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}