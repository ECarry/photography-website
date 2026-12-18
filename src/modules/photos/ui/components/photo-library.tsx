import { useState } from "react";
import { useIsMutating, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { usePhotoBulkActions } from "../../hooks/use-photo-bulk-actions";
import { usePhotoTableSelection } from "../../hooks/use-photo-table-selection";
import { useRefreshPhotoQueries } from "../../hooks/use-refresh-photo-queries";
import type { photoGetMany } from "../../types";
import { DashboardPhotoCard } from "./dashboard-photo-card";
import { PhotoBulkToolbar } from "./photo-bulk-toolbar";
import { gridLayouts, type PhotoLayout } from "../../hooks/use-photo-layout";
import { PhotoQuickView } from "./photo-quick-view";

export function PhotoLibrary({
  items,
  total,
  offset,
  layout,
}: {
  items: photoGetMany;
  total: number;
  offset: number;
  layout: PhotoLayout;
}) {
  const [previewId, setPreviewId] = useState<string>();
  const index = items.findIndex(({ id }) => id === previewId);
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
  function toggleVisibility(photo: photoGetMany[number]) {
    visibility.mutate({
      id: photo.id,
      visibility: photo.visibility === "public" ? "private" : "public",
    });
  }

  return (
    <>
      <PhotoBulkToolbar
        selected={selection.ids.length}
        pageSize={items.length}
        total={total}
        offset={offset}
        selectAll={selection.selectAll}
        bulk={bulk}
        updating={updating + removing > 0}
      />
      <fieldset
        disabled={bulk.pending}
        aria-label="Photo library"
        className={`grid min-w-0 ${layout === "List" ? "grid-cols-1 gap-2" : gridLayouts[layout]}`}
      >
        {items.map((photo) => (
          <DashboardPhotoCard
            key={photo.id}
            photo={photo}
            list={layout === "List"}
            selecting={selection.ids.length > 0}
            onPreview={() => setPreviewId(photo.id)}
            selected={selection.isSelected(photo.id)}
            isUpdating={visibility.isPending}
            onSelect={(checked) => selection.select(photo.id, checked)}
            onToggleVisibility={() => toggleVisibility(photo)}
          />
        ))}
      </fieldset>
      {index !== -1 && (
        <PhotoQuickView
          photo={items[index]}
          index={index}
          count={items.length}
          onMove={(next) => setPreviewId(items[next].id)}
          onClose={() => setPreviewId(undefined)}
          onToggleVisibility={() => toggleVisibility(items[index])}
          isUpdating={visibility.isPending}
        />
      )}
    </>
  );
}
