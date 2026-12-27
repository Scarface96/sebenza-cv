import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./intake_GET.schema";
import type { IntakeAnswers, IntakeFile } from "../intake/submit_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const url = new URL(request.url);
    const { orderId } = schema.parse({ orderId: url.searchParams.get("orderId") });
    const row = await db
      .selectFrom("intakes")
      .select(["answers", "files", "submittedAt", "updatedAt"])
      .where("orderId", "=", orderId)
      .executeTakeFirst();
    if (!row) {
      return new Response(superjson.stringify({ intake: null } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
    }
    const files = await Promise.all(
      (row.files as IntakeFile[]).map(async (f) => {
        const res = await getUrl({ visibility: "private", filename: f.key, expiresInSeconds: 3600 });
        return { name: f.name, url: res.ok ? res.url : null, sizeBytes: f.sizeBytes, contentType: f.contentType };
      }),
    );
    return new Response(
      superjson.stringify({
        intake: { answers: row.answers as IntakeAnswers, files, submittedAt: row.submittedAt, updatedAt: row.updatedAt },
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/intake failed", error);
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Failed" }), { status });
  }
}