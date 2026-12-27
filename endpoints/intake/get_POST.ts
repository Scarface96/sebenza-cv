import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { clientOrder } from "../../helpers/clientOrder";
import { schema, OutputType } from "./get_POST.schema";
import type { IntakeAnswers, IntakeFile } from "./submit_POST.schema";

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const order = await clientOrder(input.reference, input.phone);
    if (!order) {
      return json({ error: "We couldn't find an order with that number and cellphone number. Check both and try again." }, 404);
    }
    const intake = await db
      .selectFrom("intakes")
      .select(["answers", "files", "updatedAt"])
      .where("orderId", "=", order.id)
      .executeTakeFirst();
    return json({
      order: {
        reference: order.reference,
        fullName: order.fullName,
        email: order.email,
        package: order.package,
        status: order.status,
        targetJob: order.targetJob,
        closingDate: order.closingDate,
        postReference: order.postReference,
      },
      intake: intake
        ? { answers: intake.answers as IntakeAnswers, files: intake.files as IntakeFile[], updatedAt: intake.updatedAt }
        : null,
    } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Please check your details." }, 400);
    console.error("intake/get failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}