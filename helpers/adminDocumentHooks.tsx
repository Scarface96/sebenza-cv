import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminDocuments } from "../endpoints/admin/documents_GET.schema";
import { postDocumentGenerate } from "../endpoints/admin/document_generate_POST.schema";
import { postDocumentSave } from "../endpoints/admin/document_save_POST.schema";
import { postDocumentRevise } from "../endpoints/admin/document_revise_POST.schema";
import { postDocumentDelete } from "../endpoints/admin/document_delete_POST.schema";

const key = (orderId: number) => ["admin", "documents", orderId] as const;

function useList(orderId: number) {
  return useQuery({ queryKey: key(orderId), queryFn: () => getAdminDocuments({ orderId }), placeholderData: (p) => p });
}

function useInvalidate(orderId: number) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: key(orderId) });
    qc.invalidateQueries({ queryKey: ["admin", "orders"] });
  };
}

function useGenerate(orderId: number) {
  const invalidate = useInvalidate(orderId);
  return useMutation({ mutationFn: postDocumentGenerate, onSuccess: invalidate });
}

function useSave(orderId: number) {
  const invalidate = useInvalidate(orderId);
  return useMutation({ mutationFn: postDocumentSave, onSuccess: invalidate });
}

function useRevise(orderId: number) {
  const invalidate = useInvalidate(orderId);
  return useMutation({ mutationFn: postDocumentRevise, onSuccess: invalidate });
}

function useDelete(orderId: number) {
  const invalidate = useInvalidate(orderId);
  return useMutation({ mutationFn: postDocumentDelete, onSuccess: invalidate });
}

/** React Query hooks for the owner's AI Studio. */
export const adminDocumentHooks = { useList, useGenerate, useSave, useRevise, useDelete };