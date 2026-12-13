import { useIsMutating, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { deleteSelectedPhotos } from "../lib/delete-selected-photos";
import { useRefreshPhotoQueries } from "./use-refresh-photo-queries";

type PhotoChange =
  { visibility: "public" | "private" } | { isFavorite: boolean };
const deleteKey = ["photo-library", "delete-selected"];

export function usePhotoBulkActions(
  ids: string[],
  replaceSelection: (ids: string[]) => void,
) {
  const trpc = useTRPC();
  const refresh = useRefreshPhotoQueries();
  const remove = useMutation(trpc.photos.remove.mutationOptions());
  const deleting = useIsMutating({ mutationKey: deleteKey });
  const updating = useIsMutating({
    mutationKey: trpc.photos.bulkUpdate.mutationKey(),
  });

  const bulkUpdate = useMutation(
    trpc.photos.bulkUpdate.mutationOptions({
      onSuccess: async ({ updatedCount }) => {
        await refresh();
        replaceSelection([]);
        toast.success(`Updated ${updatedCount} photos`);
      },
      onError: (error) => toast.error(error.message || "Bulk update failed"),
    }),
  );

  const bulkDelete = useMutation({
    mutationKey: deleteKey,
    mutationFn: (selectedIds: string[]) =>
      deleteSelectedPhotos(selectedIds, remove.mutateAsync),
    onSuccess: async ({ deletedCount, failed }) => {
      await refresh();
      replaceSelection(failed);
      if (deletedCount) toast.success(`Deleted ${deletedCount} photos`);
      if (failed.length)
        toast.error(`Could not delete ${failed.length} photos`);
    },
  });

  const pending = deleting > 0 || updating > 0;
  function update(changes: PhotoChange) {
    if (!pending && ids.length) bulkUpdate.mutate({ ids, ...changes });
  }

  function deleteSelection() {
    if (pending || !ids.length) return;
    if (window.confirm(`Permanently delete ${ids.length} selected photos?`)) {
      bulkDelete.mutate(ids);
    }
  }

  return { pending, deleting: deleting > 0, update, deleteSelection };
}
