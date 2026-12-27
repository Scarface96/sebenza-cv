import superjson from "superjson";
import { z } from "zod";
import { db } from "../../helpers/db";
import { pricing } from "../../helpers/pricing";
import { orderQuote } from "../../helpers/orderQuote";
import { phone } from "../../helpers/phone";
import { publicSettings } from "../../helpers/publicSettings";
import { notifyOwner } from "../../helpers/notifyOwner";
import { purgeOldIntakes } from "../../helpers/purgeOldIntakes";
import { schema, OutputType } from "./create_POST.schema";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function makeReference() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return "SCV-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

function json(body: unknown, status = 200) {
  return new Response(superjson.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));

    if (input.website) {
      return json({ error: "Could not place order." }, 400);
    }

    const normalizedPhone = phone.normalize(input.phone);
    if (!normalizedPhone) {
      return json({ error: "Please enter a valid cellphone number, e.g. 082 123 4567." }, 400);
    }

    const ip = request.headers.get("x-floot-client-ip");
    if (ip) {
      const recent = await db
        .selectFrom("orders")
        .select((eb) => eb.fn.countAll<string>().as("n"))
        .where("clientIp", "=", ip)
        .where("createdAt", ">", new Date(Date.now() - 60 * 60 * 1000))
        .executeTakeFirstOrThrow();
      if (Number(recent.n) >= 5) {
        return json(
          { error: "Too many orders from this connection. Please try again in an hour or WhatsApp us." },
          429,
        );
      }
    }

    const addons = {
      extra_letter: input.addons.extra_letter ?? 0,
      extra_z83: input.packageId === "government" ? (input.addons.extra_z83 ?? 0) : 0,
      rush: 0, // Express retired; still accepted from older app versions but never charged
    };
    const totals = await orderQuote.quote({
      packageId: input.packageId,
      addons,
      phone: normalizedPhone,
      referralCode: input.referralCode,
    });
    const heardFrom =
      input.heardFrom && (pricing.leadSources as readonly string[]).includes(input.heardFrom) ? input.heardFrom : null;

    let reference = "";
    let orderId = 0;
    for (let attempt = 0; attempt < 5 && !orderId; attempt++) {
      reference = makeReference();
      try {
        const row = await db
          .insertInto("orders")
          .values({
            reference,
            fullName: input.fullName,
            phone: normalizedPhone,
            email: input.email || null,
            package: input.packageId,
            addons,
            priceLines: totals.lines,
            total: totals.total,
            deposit: totals.deposit,
            isLaunchPrice: totals.isLaunchPrice,
            targetJob: input.targetJob,
            experienceSummary: input.experienceSummary || null,
            jobAd: input.jobAd || null,
            closingDate: input.closingDate || null,
            postReference: input.postReference || null,
            squadNames: input.squadNames || null,
            heardFrom,
            referredByOrderId: totals.referrerOrderId,
            discount: totals.referralDiscount + totals.creditUsed,
            referralCreditUsed: totals.creditUsed,
            popiaConsent: true,
            clientIp: ip,
          })
          .returning("id")
          .executeTakeFirstOrThrow();
        orderId = row.id;
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code !== "23505") throw e; // retry only on duplicate reference
      }
    }
    if (!orderId) throw new Error("Could not create a unique order number");

    await db.insertInto("orderEvents").values({ orderId, status: "new" }).execute();

    const settings = await publicSettings();
    await purgeOldIntakes();

    const pkgName = pricing.getPackage(input.packageId).name;
    await notifyOwner({
      subject: `New order ${reference}: ${pkgName} (${pricing.formatRand(totals.total)})`,
      lines: [
        `${input.fullName} ordered the ${pkgName}.`,
        `Total ${pricing.formatRand(totals.total)}, deposit ${pricing.formatRand(totals.deposit)}.`,
        `Job: ${input.targetJob}`,
        input.closingDate ? `Closing date: ${input.closingDate}` : "",
        `Deliver within ${pricing.getPackage(input.packageId).turnaround} of deposit and information.`,
        `WhatsApp them: https://wa.me/${normalizedPhone}`,
      ],
    });

    return json({
      reference,
      lines: totals.lines,
      total: totals.total,
      deposit: totals.deposit,
      balance: totals.balance,
      messages: totals.messages,
      settings,
    } satisfies OutputType);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return json({ error: error.issues[0]?.message ?? "Please check your details." }, 400);
    }
    console.error("orders/create failed", error);
    return json({ error: "Something went wrong placing your order. Please try again." }, 500);
  }
}