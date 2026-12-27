import { z } from "zod";
import superjson from "superjson";
import type { Selectable } from "kysely";
import type { Reviews, ShowcaseItems } from "../../helpers/schema";

export const schema = z.object({});

export type AdminReview = Selectable<Reviews> & { orderReference: string | null };
export type AdminShowcase = Selectable<ShowcaseItems>;
export type OutputType = { reviews: AdminReview[]; showcase: AdminShowcase[] };

export const getAdminContent = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/admin/content`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};