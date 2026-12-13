import { useIsMutating, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { usePhotoBulkActions } from "../../hooks/use-photo-bulk-actions";
import { usePhotoTableSelection } from "../../hooks/use-photo-table-selection";
import { useRefreshPhotoQueries } from "../../hooks/use-refresh-photo-queries";
import type { photoGetMany } from "../../types";
import { DashboardPhotoCard } from "./dashboard-photo-card";
import { PhotoBulkToolbar } from "./photo-bulk-toolbar";

export function PhotoLibrary({
  items,
  total,
}: {
  items: photoGetMany;
  total: number;
}) {
  const trpc = useTRPC();
  const refresh = useRefreshPhotoQueries();
  const selection = usePhotoTableSelection(items);
  const bulk = usePhotoBulkActions(selection.ids, selection.replace);
  const updating = useIsMutating({
    mutationKey: trpc.photos.update.mutationKey(),
  });
  const removing = useIsMutating({
    mutationKey: trpc.photos.remove.mutationKey(),
  });
  const visibility = useMutation(
    trpc.photos.update.mutationOptions({
      onSuccess: refresh,
      onError: (error) => toast.error(error.message || "Photo update failed"),
    }),
  );

  return (
    <>
      <PhotoBulkToolbar
        selected={selection.ids.length}
        pageSize={items.length}
        total={total}
        selectAll={selection.selectAll}
        bulk={bulk}
        updating={updating + removing > 0}
      />
      <fieldset
        disabled={bulk.pending}
        aria-label="Photo library"
        className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      >
        {items.map((photo) => (
          <DashboardPhotoCard
            key={photo.id}
            photo={photo}
            selected={selection.isSelected(photo.id)}
            isUpdating={visibility.isPending}
            onSelect={(checked) => selection.select(photo.id, checked)}
            onToggleVisibility={() =>
              visibility.mutate({
                id: photo.id,
                visibility:
                  photo.visibility === "public" ? "private" : "public",
              })
            }
          />
        ))}
      </fieldset>
    </>
  );
}
