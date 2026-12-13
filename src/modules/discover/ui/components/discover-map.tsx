import { useMemo } from "react";
import Mapbox from "@/modules/mapbox/ui/components/map";
import VectorCombined from "@/components/vector-combined";
import { PhotoMarker } from "@/modules/discover/ui/components/photo-marker";
import { ClusterMarker } from "@/modules/discover/ui/components/cluster-marker";
import type { PhotoPoint } from "@/modules/discover/lib/clustering";
import {
  DISCOVER_DETAILS_PAGE_SIZE,
  DISCOVER_MAP_POINT_LIMIT,
} from "@/modules/discover/lib/photo-payload";
import { useMapViewport } from "../../hooks/use-map-viewport";
import { useMapInteractions } from "../../hooks/use-map-interactions";
import type { PhotoSelection } from "../../hooks/use-photo-selection";

interface DiscoverMapProps {
  isMobile: boolean;
  focusPoints: PhotoPoint[] | null;
  onSelect: PhotoSelection["select"];
  onClear: () => void;
}

export function DiscoverMap({
  isMobile,
  focusPoints,
  onSelect,
  onClear,
}: DiscoverMapProps) {
  const {
    mapRef,
    updateViewportBounds,
    hasMoreMapPhotos,
    clusters,
    singlePhotos,
    handleMove,
    getClusterPhotos,
  } = useMapViewport();
  useMapInteractions(mapRef, updateViewportBounds, focusPoints, isMobile);
  const hasSelection = !!focusPoints;
  // Convert clusters and photos to map markers
  const markers = useMemo(() => {
    const result: Array<{
      id: string;
      longitude: number;
      latitude: number;
      element: React.ReactNode;
    }> = [];

    // Add cluster markers
    clusters.forEach((cluster) => {
      result.push({
        id: cluster.id,
        longitude: cluster.longitude,
        latitude: cluster.latitude,
        element: (
          <ClusterMarker
            cluster={cluster}
            onClick={() => {
              const points = getClusterPhotos(
                cluster.clusterId,
                DISCOVER_DETAILS_PAGE_SIZE,
              );
              if (points.length > 0) {
                onSelect(points, {
                  id: cluster.clusterId,
                  count: cluster.count,
                  getPage: getClusterPhotos,
                });
              }
            }}
          />
        ),
      });
    });

    // Add single photo markers
    singlePhotos.forEach((photo) => {
      result.push({
        id: photo.id,
        longitude: photo.longitude!,
        latitude: photo.latitude!,
        element: (
          <PhotoMarker
            photo={photo}
            onClick={() => {
              onSelect([photo]);
            }}
          />
        ),
      });
    });

    return result;
  }, [clusters, singlePhotos, onSelect, getClusterPhotos]);
  return (
    <div
      className="relative h-full rounded-xl overflow-hidden"
      style={{ width: !isMobile && hasSelection ? "50%" : "100%" }}
    >
      {hasMoreMapPhotos && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-background/90 px-3 py-1.5 text-center text-xs text-muted-foreground shadow-sm backdrop-blur"
        >
          Showing up to {DISCOVER_MAP_POINT_LIMIT} photos. Zoom in to narrow the
          area.
        </div>
      )}
      <Mapbox
        ref={mapRef}
        id="discoverMap"
        initialViewState={{
          longitude: 121.2816980216146,
          latitude: 31.31395498607465,
          zoom: 3,
        }}
        markers={markers}
        onLoad={updateViewportBounds}
        onMove={handleMove}
        onMoveEnd={updateViewportBounds}
        onMapClick={() => {
          if (hasSelection) {
            onClear();
          }
        }}
      />
      <div className="absolute right-0 bottom-0 z-10">
        <VectorCombined title="Discover" position="bottom-right" />
      </div>
    </div>
  );
}
