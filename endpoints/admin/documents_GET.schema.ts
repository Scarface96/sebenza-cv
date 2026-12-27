import { z } from "zod";
import superjson from "superjson";
import type { Selectable } from "kysely";
import type { OrderDocuments, OrderStatus, PackageId } from "../../helpers/schema";
import type { Z83Data } from "../../helpers/z83";

export const schema = z.object({ orderId: z.coerce.number().int().positive() });
export type InputType = z.input<typeof schema>;

export type AdminDocument = Omit<Selectable<OrderDocuments>, "z83"> & { z83: Z83Data | null };

export type OutputType = {
  order: {
    id: number;
    reference: string;
    fullName: string;
    phone: string;
    package: PackageId;
    status: OrderStatus;
    targetJob: string;
    jobAd: string | null;
    closingDate: string | null;
    postReference: string | null;
    hasIntake: boolean;
    intakeFiles: number;
  };
  documents: AdminDocument[];
  /** Floot credits spent on AI for this order. */
  creditsUsed: number;
};

export const getAdminDocuments = async (input: InputType, init?: RequestInit): Promise<OutputType> => {
  const v = schema.parse(input);
  const result = await fetch(`/_api/admin/documents?orderId=${v.orderId}`, { method: "GET", ...init });
  if (!result.ok) {
    const err = superjson.parse<{ error: string }>(await result.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await result.text());
};