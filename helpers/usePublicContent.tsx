import { useQuery } from "@tanstack/react-query";
import { getPublicContent } from "../endpoints/content/public_GET.schema";

export function usePublicContent() {
  return useQuery({
    queryKey: ["content", "public"],
    queryFn: () => getPublicContent(),
  });
}
