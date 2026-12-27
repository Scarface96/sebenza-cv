import superjson from "superjson";
import { z } from "zod";
import { orderQuote } from "../../helpers/orderQuote";
import { schema, OutputType } from "./quote_POST.schema";

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const addons = {
      extra_letter: input.addons.extra_letter ?? 0,
      extra_z83: input.packageId === "government" ? (input.addons.extra_z83 ?? 0) : 0,
      rush: 0, // Express retired; still accepted from older app versions but never charged
    };
    const q = await orderQuote.quote({ packageId: input.packageId, addons, phone: input.phone, referralCode: input.referralCode });
    return new Response(
      superjson.stringify({ lines: q.lines, total: q.total, deposit: q.deposit, balance: q.balance, messages: q.messages } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(superjson.stringify({ error: error.issues[0]?.message ?? "Invalid request" }), { status: 400 });
    }
    console.error("orders/quote failed", error);
    return new Response(superjson.stringify({ error: "Could not work out the price. Please try again." }), { status: 500 });
  }
}