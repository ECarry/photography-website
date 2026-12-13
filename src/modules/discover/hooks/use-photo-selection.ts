import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import type { PhotoPoint } from "@/modules/discover/lib/clustering";
import type { DiscoverPhotoDetails } from "@/modules/discover/types";
import { DISCOVER_DETAILS_PAGE_SIZE } from "@/modules/discover/lib/photo-payload";

interface SelectedCluster {
  id: number;
  count: number;
  getPage: (clusterId: number, limit?: number, offset?: number) => PhotoPoint[];
}

export type PhotoSelection = ReturnType<typeof usePhotoSelection>;

export function usePhotoSelection() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  // Keep the original cluster index for pagination even after the map refocuses.
  const [selection, setSelection] = useState<{
    points: PhotoPoint[];
    cluster?: SelectedCluster;
  } | null>(null);
  const [offset, setOffset] = useState(0);
  const [photos, setPhotos] = useState<DiscoverPhotoDetails[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const selectedPhotoRequestRef = useRef(0);
  const pendingPhotoPageRef = useRef<{
    points: PhotoPoint[];
    append: boolean;
  } | null>(null);
  const loadPhotoDetails = useCallback(
    async (points: PhotoPoint[], requestId: number, append: boolean) => {
      if (points.length === 0) return;

      pendingPhotoPageRef.current = { points, append };
      setIsLoading(true);
      setHasError(false);

      try {
        const details = await queryClient.fetchQuery(
          trpc.discover.getPhotosByIds.queryOptions({
            ids: points.map((point) => point.id),
          }),
        );
        if (requestId !== selectedPhotoRequestRef.current) return;

        const detailsById = new Map(details.map((photo) => [photo.id, photo]));
        const loadedPhotos = points.flatMap((point) => {
          const photo = detailsById.get(point.id);
          return photo ? [photo] : [];
        });

        setOffset((current) =>
          append ? current + points.length : points.length,
        );
        setPhotos((current) =>
          append ? [...current, ...loadedPhotos] : loadedPhotos,
        );
        pendingPhotoPageRef.current = null;
      } catch {
        if (requestId === selectedPhotoRequestRef.current) {
          setHasError(true);
        }
      } finally {
        if (requestId === selectedPhotoRequestRef.current) {
          setIsLoading(false);
        }
      }
    },
    [queryClient, trpc],
  );

  const select = useCallback(
    (points: PhotoPoint[], cluster?: SelectedCluster) => {
      const requestId = ++selectedPhotoRequestRef.current;
      setSelection({ points, cluster });
      setOffset(0);
      setPhotos([]);
      void loadPhotoDetails(points, requestId, false);
    },
    [loadPhotoDetails],
  );

  function clear() {
    selectedPhotoRequestRef.current += 1;
    pendingPhotoPageRef.current = null;
    setSelection(null);
    setOffset(0);
    setPhotos([]);
    setIsLoading(false);
    setHasError(false);
  }

  function loadMore() {
    const cluster = selection?.cluster;
    if (!cluster || isLoading || hasError || offset >= cluster.count) return;
    const points = cluster.getPage(
      cluster.id,
      DISCOVER_DETAILS_PAGE_SIZE,
      offset,
    );
    void loadPhotoDetails(points, selectedPhotoRequestRef.current, true);
  }

  function retry() {
    const pendingPage = pendingPhotoPageRef.current;
    if (!pendingPage) return;
    void loadPhotoDetails(
      pendingPage.points,
      selectedPhotoRequestRef.current,
      pendingPage.append,
    );
  }
  return {
    photos,
    total: selection?.cluster?.count ?? selection?.points.length ?? 0,
    focusPoints: selection?.points ?? null,
    isLoading,
    hasError,
    select,
    clear,
    loadMore,
    retry,
  };
}
