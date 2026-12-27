import superjson from "superjson";
import { db } from "../../helpers/db";
import { phone } from "../../helpers/phone";
import { requireAdmin } from "../../helpers/requireAdmin";
import { schema, OutputType } from "./settings_POST.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    const input = schema.parse(superjson.parse(await request.text()));
    let whatsapp = "";
    if (input.whatsappNumber) {
      const n = phone.normalize(input.whatsappNumber);
      if (!n) throw Object.assign(new Error("Enter a valid WhatsApp number, e.g. 082 123 4567"), { status: 400 });
      whatsapp = n;
    }
    let cashSend = "";
    if (input.cashSendNumber) {
      const n = phone.normalize(input.cashSendNumber);
      if (!n) throw Object.assign(new Error("Enter a valid cash-send cellphone number"), { status: 400 });
      cashSend = n;
    }
    await db
      .updateTable("businessSettings")
      .set({ ...input, whatsappNumber: whatsapp, cashSendNumber: cashSend, updatedAt: new Date() })
      .where("id", "=", 1)
      .execute();
    return new Response(superjson.stringify({ ok: true } satisfies OutputType), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (!(error as { status?: number }).status) console.error("admin/settings failed", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Could not save settings" }),
      { status },
    );
  }
}