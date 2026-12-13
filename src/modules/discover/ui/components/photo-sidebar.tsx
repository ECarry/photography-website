import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { PhotoSelection } from "../../hooks/use-photo-selection";
import { PhotoPreview } from "./photo-preview";

function DiscoverPhotoGallery({
  photos,
  total,
  isLoading,
  hasError,
  retry: onRetry,
  loadMore: onLoadMore,
}: PhotoSelection) {
  return (
    <div className="grid w-full grid-cols-2 gap-x-3 gap-y-7">
      {photos.map((photo) => (
        <PhotoPreview key={photo.id} photo={photo} />
      ))}
      {isLoading && (
        <p
          role="status"
          className="col-span-2 py-3 text-center text-xs text-muted-foreground"
        >
          Loading photo details...
        </p>
      )}
      {hasError && (
        <div className="col-span-2 flex flex-col items-center gap-2 py-3">
          <p role="alert" className="text-xs text-muted-foreground">
            Could not load photo details.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
      {!isLoading && !hasError && photos.length < total && (
        <div className="col-span-2 flex flex-col items-center gap-2 py-3">
          <p className="text-xs text-muted-foreground">
            Showing {photos.length} of {total} photos
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLoadMore}
            className="h-8"
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}

export function PhotoSidebar({
  selection,
  isMobile,
}: {
  selection: PhotoSelection;
  isMobile: boolean;
}) {
  const { photos, total, clear } = selection;
  const selectionSummary =
    photos.length < total
      ? `Showing ${photos.length} of ${total} photos`
      : `${total} ${total === 1 ? "photo" : "photos"}`;
  const closeButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={clear}
      aria-label="Clear photo selection"
      title="Clear selection"
    >
      <X className="size-4" />
    </Button>
  );
  const gallery = <DiscoverPhotoGallery {...selection} />;
  if (isMobile)
    return (
      <Drawer
        open={total > 0}
        onOpenChange={(open) => {
          if (!open) clear();
        }}
      >
        <DrawerContent className="md:hidden inset-0 h-screen w-screen rounded-none">
          <div className="flex flex-col h-full">
            <DrawerHeader className="flex flex-row items-center justify-between gap-4 text-left">
              <div className="min-w-0 text-left">
                <DrawerTitle>Photos in this area</DrawerTitle>
                <DrawerDescription>{selectionSummary}</DrawerDescription>
              </div>
              {closeButton}
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-6 hide-scrollbar">
              {gallery}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    );
  if (!total) return null;
  return (
    <div className="hidden h-full w-1/2 flex-col overflow-hidden rounded-xl bg-background md:flex">
      <header className="flex shrink-0 items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground">
            Photos in this area
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {selectionSummary}
          </p>
        </div>
        {closeButton}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-background px-5 pb-5 hide-scrollbar">
        {gallery}
      </div>
    </div>
  );
}
