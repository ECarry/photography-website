"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { Skeleton } from "@/components/ui/skeleton";
import { usePhotoSelection } from "../../hooks/use-photo-selection";
import { DiscoverMap } from "../components/discover-map";
import { PhotoSidebar } from "../components/photo-sidebar";

export const DiscoverLoading = () => {
  return (
    <div className="w-full h-full rounded-xl overflow-hidden">
      <div className="relative h-full rounded-xl overflow-hidden bg-muted">
        <Skeleton className="w-full h-full" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Loading map...</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DiscoverView = () => {
  const isMobile = useIsMobile();
  const selection = usePhotoSelection();

  return (
    <div className="flex h-full w-full gap-x-3 overflow-hidden rounded-xl">
      <DiscoverMap
        isMobile={isMobile}
        focusPoints={selection.focusPoints}
        onSelect={selection.select}
        onClear={selection.clear}
      />
      <PhotoSidebar selection={selection} isMobile={isMobile} />
    </div>
  );
};
