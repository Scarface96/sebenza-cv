import superjson from "superjson";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { aiWriter } from "../../helpers/aiWriter";
import { schema, OutputType } from "./document_revise_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const doc = await db.selectFrom("orderDocuments").selectAll().where("id", "=", input.id).executeTakeFirst();
    if (!doc) throw Object.assign(new Error("Document not found"), { status: 404 });
    const body = input.body ?? doc.body;
    if (!body.trim()) throw Object.assign(new Error("Write or generate the document first."), { status: 400 });
    const ctx = await aiWriter.loadContext(doc.orderId);
    const instructions = doc.clientFeedback && doc.status === "changes_requested"
      ? `${input.instructions}\n\nThe client asked for: ${doc.clientFeedback}`
      : input.instructions;
    const res = await aiWriter.revise(ctx, { id: doc.id, kind: doc.kind, body }, input.provider, instructions);
    const row = await db
      .updateTable("orderDocuments")
      .set({ body: res.body, aiNotes: res.notes || null, provider: input.provider, aiModel: res.model, updatedAt: new Date() })
      .where("id", "=", doc.id)
      .returningAll()
      .executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ document: { ...row, z83: null } } satisfies OutputType), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const e = aiWriter.toHttpError(error);
    return new Response(superjson.stringify({ error: e.message, code: e.code }), { status: e.status });
  }
}