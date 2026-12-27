import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postOrderUpdate } from "../endpoints/admin/order_update_POST.schema";

export function useUpdateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: postOrderUpdate,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "orders"] }),
  });
}