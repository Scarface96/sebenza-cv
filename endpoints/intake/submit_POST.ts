import superjson from "superjson";
import { z } from "zod";
import { getInfo } from "@floot/storage";
import { db } from "../../helpers/db";
import { clientOrder } from "../../helpers/clientOrder";
import { notifyOwner } from "../../helpers/notifyOwner";
import { pricing } from "../../helpers/pricing";
import { schema, OutputType } from "./submit_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await clientOrder(input.reference, input.phone);
    if (!order) return json({ error: "We couldn't find that order." }, 404);
    if (order.status === "completed" || order.status === "cancelled") {
      return json({ error: "This order is closed. WhatsApp us if you need to change something." }, 400);
    }
    const prefix = `intake/${order.reference}/`;
    for (const f of input.files) {
      if (!f.key.startsWith(prefix) || f.key.includes("..")) return json({ error: "Invalid file." }, 400);
      const info = await getInfo({ visibility: "private", filename: f.key });
      if (!info.ok || !info.exists) return json({ error: `"${f.name}" didn't finish uploading. Please add it again.` }, 400);
    }
    const answers = { ...input.answers, idNumber: order.package === "government" ? input.answers.idNumber : "" };

    const existing = await db.selectFrom("intakes").select("id").where("orderId", "=", order.id).executeTakeFirst();
    if (existing) {
      await db
        .updateTable("intakes")
        .set({ answers, files: input.files, updatedAt: new Date() })
        .where("id", "=", existing.id)
        .execute();
    } else {
      await db.insertInto("intakes").values({ orderId: order.id, answers, files: input.files }).execute();
    }

    await notifyOwner({
      subject: `${existing ? "Updated" : "New"} client details: ${order.reference} (${order.fullName})`,
      lines: [
        `${order.fullName} ${existing ? "updated" : "sent"} their details for the ${pricing.getPackage(order.package).name}.`,
        `${input.files.length} file${input.files.length === 1 ? "" : "s"} uploaded.`,
        "Open the order in your dashboard and use \"Copy AI brief\" to start the draft.",
      ],
    });
    return json({ ok: true } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return json({ error: issue?.message ?? "Please check your answers." }, 400);
    }
    console.error("intake/submit failed", error);
    return json({ error: "Could not save your details. Please try again." }, 500);
  }
}