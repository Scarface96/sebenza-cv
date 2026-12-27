import { useQuery } from "@tanstack/react-query";
import { getAdminOrders, InputType } from "../endpoints/admin/orders_GET.schema";

export const ADMIN_ORDERS_KEY = ["admin", "orders"] as const;

export function useAdminOrders(input: InputType) {
  return useQuery({
    queryKey: [...ADMIN_ORDERS_KEY, input.status ?? "open", input.search ?? ""],
    queryFn: () => getAdminOrders(input),
    placeholderData: (prev) => prev,
  });
}