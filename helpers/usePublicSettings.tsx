import { useQuery } from "@tanstack/react-query";
import { getPublicSettings } from "../endpoints/settings/public_GET.schema";

export const PUBLIC_SETTINGS_KEY = ["settings", "public"] as const;

export function usePublicSettings() {
  return useQuery({
    queryKey: PUBLIC_SETTINGS_KEY,
    queryFn: () => getPublicSettings(),
  });
}