import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postAdminSettings } from "../endpoints/admin/settings_POST.schema";

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: postAdminSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "public"] }),
  });
}