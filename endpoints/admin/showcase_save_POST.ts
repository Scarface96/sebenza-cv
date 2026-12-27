import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./showcase_save_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.action === "delete") {
      await db.deleteFrom("showcaseItems").where("id", "=", input.id).execute();
    } else {
      const values = {
        title: input.title,
        package: input.package ?? null,
        beforeText: input.beforeText,
        afterText: input.afterText,
        consentConfirmed: true,
        published: input.published,
        sortOrder: input.sortOrder ?? 0,
      };
      if (input.id) {
        await db.updateTable("showcaseItems").set(values).where("id", "=", input.id).execute();
      } else {
        await db.insertInto("showcaseItems").values(values).execute();
      }
    }
    return new Response(superjson.stringify({ ok: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(superjson.stringify({ error: error.issues[0]?.message ?? "Invalid" }), { status: 400 });
    }
    const status = (error as { status?: number }).status ?? 500;
    if (status >= 500) console.error("admin/showcase_save failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}