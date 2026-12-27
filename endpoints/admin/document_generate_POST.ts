import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { aiWriter } from "../../helpers/aiWriter";
import { documentKinds } from "../../helpers/documentKinds";
import { z83 } from "../../helpers/z83";
import { schema, OutputType } from "./document_generate_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const ctx = await aiWriter.loadContext(input.orderId);

    if (input.providers.length === 0) {
      const row = await db
        .insertInto("orderDocuments")
        .values({
          orderId: input.orderId,
          kind: input.kind,
          title: documentKinds.label(input.kind),
          body: "",
          z83: input.kind === "z83" ? z83.prefill(ctx.order, ctx.answers) : null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      return json({ documents: [{ ...row, z83: row.z83 ? z83.normalize(row.z83) : null }], errors: [] } satisfies OutputType);
    }

    const providers = [...new Set(input.providers)];
    const results = await Promise.allSettled(
      providers.map((p) => aiWriter.generateAndSave(ctx, input.kind, p, { jobAd: input.jobAd, instructions: input.instructions })),
    );
    const documents: OutputType["documents"] = [];
    const errors: OutputType["errors"] = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") documents.push({ ...r.value, z83: r.value.z83 ? z83.normalize(r.value.z83) : null });
      else {
        const e = aiWriter.toHttpError(r.reason);
        errors.push({ provider: providers[i], error: e.message, code: e.code });
      }
    });
    if (documents.length === 0) {
      const first = results[0].status === "rejected" ? aiWriter.toHttpError(results[0].reason) : null;
      return json({ error: errors.map((e) => `${documentKinds.providerLabel(e.provider as never)}: ${e.error}`).join(" "), code: first?.code }, first?.status ?? 502);
    }
    return json({ documents, errors } satisfies OutputType);
  } catch (error) {
    const e = aiWriter.toHttpError(error);
    return json({ error: e.message, code: e.code }, e.status);
  }
}