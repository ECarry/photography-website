import { useEffect, type RefObject } from "react";
import type { MapRef } from "react-map-gl/mapbox";
import type { PhotoPoint } from "../lib/clustering";

function focusPhotos(map: MapRef, points: PhotoPoint[]) {
  const coordinates = points.flatMap(({ latitude, longitude }) =>
    latitude != null && longitude != null ? [{ latitude, longitude }] : [],
  );
  if (!coordinates.length) return;

  const longitudes = coordinates.map((point) => point.longitude);
  const latitudes = coordinates.map((point) => point.latitude);
  const west = Math.min(...longitudes);
  const east = Math.max(...longitudes);
  const south = Math.min(...latitudes);
  const north = Math.max(...latitudes);
  const options = {
    padding: { top: 50, bottom: 50, left: 50, right: 50 },
    duration: 1000,
  };

  if (west === east && south === north) {
    map.flyTo({ ...options, center: [west, south] });
  } else {
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      { ...options, maxZoom: 10 },
    );
  }
}

export function useMapInteractions(
  mapRef: RefObject<MapRef | null>,
  updateViewportBounds: () => void,
  focusPoints: PhotoPoint[] | null,
  isMobile: boolean,
) {
  useEffect(() => {
    if (isMobile || !mapRef.current) return;

    // Wait for the desktop sidebar to change the map container's width.
    const timer = setTimeout(() => {
      const map = mapRef.current;
      if (!map) return;
      map.resize();
      updateViewportBounds();
      if (focusPoints) focusPhotos(map, focusPoints);
    }, 100);

    return () => clearTimeout(timer);
  }, [mapRef, updateViewportBounds, focusPoints, isMobile]);
}
