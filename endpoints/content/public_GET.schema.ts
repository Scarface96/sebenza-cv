import { z } from "zod";
import superjson from "superjson";
import type { PackageId } from "../../helpers/schema";

export const schema = z.object({});

export type PublicReview = {
  id: number;
  displayName: string;
  location: string | null;
  package: PackageId | null;
  rating: number;
  body: string;
  verified: boolean;
  createdAt: Date;
};

export type PublicShowcase = {
  id: number;
  title: string;
  package: PackageId | null;
  beforeText: string;
  afterText: string;
};

export type OutputType = {
  reviews: PublicReview[];
  showcase: PublicShowcase[];
  ratingAverage: number | null;
  ratingCount: number;
};

export const getPublicContent = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/content/public`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};