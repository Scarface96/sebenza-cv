import superjson from "superjson";
import { z } from "zod";
import { upload } from "@floot/storage";
import { clientOrder } from "../../helpers/clientOrder";
import { schema, OutputType } from "./upload_url_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await clientOrder(input.reference, input.phone);
    if (!order) return json({ error: "We couldn't find that order." }, 404);
    if (order.status === "completed" || order.status === "cancelled") {
      return json({ error: "This order is closed." }, 400);
    }
    const safe = input.filename.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80) || "file";
    const key = `intake/${order.reference}/${crypto.randomUUID()}-${safe}`;
    const res = await upload({ visibility: "private", filename: key, contentType: input.contentType, sizeBytes: input.sizeBytes, ifAbsent: true });
    if (!res.ok) {
      console.error("intake upload_url failed", res.error);
      return json({ error: "Upload isn't available right now. Please send the file on WhatsApp." }, 500);
    }
    return json({ presignedUrl: res.presignedUrl, headers: res.headers, key } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Invalid file." }, 400);
    console.error("intake/upload_url failed", error);
    return json({ error: "Could not start the upload." }, 500);
  }
}