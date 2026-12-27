import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminContent } from "../endpoints/admin/content_GET.schema";
import { postReviewSave } from "../endpoints/admin/review_save_POST.schema";
import { postShowcaseSave } from "../endpoints/admin/showcase_save_POST.schema";

/** Admin reviews + showcase data and the mutations that change them. */
export function useAdminContent() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "content"], queryFn: () => getAdminContent() });
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin", "content"] });
    qc.invalidateQueries({ queryKey: ["content", "public"] });
  };
  const saveReview = useMutation({ mutationFn: postReviewSave, onSuccess: invalidate });
  const saveShowcase = useMutation({ mutationFn: postShowcaseSave, onSuccess: invalidate });
  return { query, saveReview, saveShowcase };
}