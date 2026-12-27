import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../../helpers/db";
import { requireAdmin } from "../../helpers/requireAdmin";
import { purgeOldIntakes } from "../../helpers/purgeOldIntakes";
import { schema, OutputType, AdminOrder } from "./orders_GET.schema";

export async function handle(request: Request) {
  try {
    await requireAdmin(request);
    await purgeOldIntakes();
    const url = new URL(request.url);
    const input = schema.parse({
      status: url.searchParams.get("status") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
    });

    let q = db
      .selectFrom("orders")
      .leftJoin("orders as ref", "ref.id", "orders.referredByOrderId")
      .leftJoin("intakes", "intakes.orderId", "orders.id")
      .select([
        "orders.id",
        "orders.reference",
        "orders.fullName",
        "orders.phone",
        "orders.email",
        "orders.package",
        "orders.priceLines",
        "orders.total",
        "orders.deposit",
        "orders.amountPaid",
        "orders.isLaunchPrice",
        "orders.targetJob",
        "orders.experienceSummary",
        "orders.jobAd",
        "orders.closingDate",
        "orders.postReference",
        "orders.squadNames",
        "orders.status",
        "orders.adminNotes",
        "orders.popiaConsent",
        "orders.createdAt",
        "orders.updatedAt",
        "orders.heardFrom",
        "orders.referredByOrderId",
        "orders.discount",
        "orders.referralCreditUsed",
        "orders.dataErased",
        "ref.reference as referredByReference",
        "intakes.id as intakeId",
      ])
      .orderBy("orders.createdAt", "desc")
      .limit(300);

    if (input.status === "open") {
      q = q.where("orders.status", "not in", ["completed", "cancelled"]);
    } else if (input.status !== "all") {
      q = q.where("orders.status", "=", input.status);
    }
    if (input.search) {
      const term = `%${input.search.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
      const digits = input.search.replace(/[^0-9]/g, "");
      q = q.where((eb) =>
        eb.or([
          eb("orders.fullName", "ilike", term),
          eb("orders.reference", "ilike", term),
          eb("orders.targetJob", "ilike", term),
          ...(digits.length >= 4 ? [eb("orders.phone", "like", `%${digits.slice(-9)}%`)] : []),
        ]),
      );
    }

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [rows, stats, sources] = await Promise.all([
      q.execute(),
      db
        .selectFrom("orders")
        .select([
          sql<string>`count(*) filter (where created_at >= ${weekAgo})`.as("ordersThisWeek"),
          sql<string>`count(*) filter (where status not in ('completed','cancelled'))`.as("openOrders"),
          sql<string>`count(*) filter (where status = 'new')`.as("awaitingDeposit"),
          sql<string>`coalesce(sum(total) filter (where created_at >= ${monthStart} and status <> 'cancelled'), 0)`.as("receivedThisMonth"),
          sql<string>`coalesce(sum(amount_paid), 0)`.as("receivedAllTime"),
          sql<string>`coalesce(sum(greatest(total - amount_paid, 0)) filter (where status <> 'cancelled'), 0)`.as("outstanding"),
        ])
        .executeTakeFirstOrThrow(),
      db
        .selectFrom("orders")
        .select([sql<string>`coalesce(heard_from, 'Not asked')`.as("source"), sql<string>`count(*)`.as("orders")])
        .where("createdAt", ">=", monthAgo)
        .where("status", "<>", "cancelled")
        .groupBy(sql`coalesce(heard_from, 'Not asked')`)
        .orderBy(sql`count(*)`, "desc")
        .execute(),
    ]);

    return new Response(
      superjson.stringify({
        orders: rows.map(({ intakeId, ...r }) => ({
          ...r,
          priceLines: r.priceLines as AdminOrder["priceLines"],
          hasIntake: intakeId !== null,
        })),
        stats: {
          ordersThisWeek: Number(stats.ordersThisWeek),
          openOrders: Number(stats.openOrders),
          awaitingDeposit: Number(stats.awaitingDeposit),
          receivedThisMonth: Number(stats.receivedThisMonth),
          receivedAllTime: Number(stats.receivedAllTime),
          outstanding: Number(stats.outstanding),
          sources: sources.map((s) => ({ source: s.source, orders: Number(s.orders) })),
        },
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (status >= 500 || !(error as { status?: number }).status) console.error("admin/orders failed", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Failed to load orders" }),
      { status },
    );
  }
}