import superjson from "superjson";
import { publicSettings } from "../../helpers/publicSettings";
import { OutputType } from "./public_GET.schema";

export async function handle(_request: Request) {
  try {
    const settings = await publicSettings();
    return new Response(superjson.stringify({ settings } satisfies OutputType), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("settings/public failed", error);
    return new Response(superjson.stringify({ error: "Could not load business details." }), { status: 500 });
  }
}