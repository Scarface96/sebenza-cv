import superjson from "superjson";
import { db } from "../../helpers/db";
import { OutputType } from "./public_GET.schema";

export async function handle(_request: Request) {
  try {
    const [reviews, showcase] = await Promise.all([
      db
        .selectFrom("reviews")
        .select(["id", "displayName", "location", "package", "rating", "body", "orderId", "createdAt"])
        .where("status", "=", "approved")
        .where("consentPublish", "=", true)
        .orderBy("createdAt", "desc")
        .limit(30)
        .execute(),
      db
        .selectFrom("showcaseItems")
        .select(["id", "title", "package", "beforeText", "afterText"])
        .where("published", "=", true)
        .where("consentConfirmed", "=", true)
        .orderBy("sortOrder", "asc")
        .orderBy("createdAt", "desc")
        .limit(12)
        .execute(),
    ]);
    const ratingCount = reviews.length;
    const ratingAverage = ratingCount ? Math.round((reviews.reduce((t, r) => t + r.rating, 0) / ratingCount) * 10) / 10 : null;
    return new Response(
      superjson.stringify({
        reviews: reviews.map(({ orderId, ...r }) => ({ ...r, verified: orderId !== null })),
        showcase,
        ratingAverage,
        ratingCount,
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("content/public failed", error);
    return new Response(superjson.stringify({ error: "Could not load reviews." }), { status: 500 });
  }
}