import { useCallback, useRef, useState } from "react";
import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import type { MapRef } from "react-map-gl/mapbox";
import { useTRPC } from "@/trpc/client";
import { usePhotoClustering } from "@/modules/discover/hooks/use-photo-clustering";
import {
  expandViewportBounds,
  type DiscoverBounds,
} from "@/modules/discover/lib/viewport-bounds";

export function useMapViewport() {
  const mapRef = useRef<MapRef>(null);
  const trpc = useTRPC();
  const [viewportBounds, setViewportBounds] = useState<DiscoverBounds | null>(
    null,
  );
  const { data: photoResponse } = useQuery(
    trpc.discover.getManyPhotos.queryOptions(
      viewportBounds ? { bounds: viewportBounds } : skipToken,
      {
        staleTime: 30_000,
        gcTime: 60_000,
        placeholderData: keepPreviousData,
        throwOnError: true,
      },
    ),
  );
  const photoData = photoResponse?.photos ?? [];
  const hasMoreMapPhotos = photoResponse?.hasMore ?? false;

  const updateViewportBounds = useCallback(() => {
    const mapBounds = mapRef.current?.getBounds();
    if (!mapBounds) return;

    const nextBounds = expandViewportBounds({
      west: mapBounds.getWest(),
      south: mapBounds.getSouth(),
      east: mapBounds.getEast(),
      north: mapBounds.getNorth(),
    });

    setViewportBounds((current) => {
      if (
        current &&
        current.west === nextBounds.west &&
        current.south === nextBounds.south &&
        current.east === nextBounds.east &&
        current.north === nextBounds.north
      ) {
        return current;
      }
      return nextBounds;
    });
  }, []);

  const { clusters, singlePhotos, handleMove, getClusterPhotos } =
    usePhotoClustering({
      photos: photoData,
      bounds: viewportBounds,
      initialZoom: 3,
    });

  return {
    mapRef,
    updateViewportBounds,
    hasMoreMapPhotos,
    clusters,
    singlePhotos,
    handleMove,
    getClusterPhotos,
  };
}
