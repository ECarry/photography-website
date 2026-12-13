import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import type { MapRef } from "react-map-gl/mapbox";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, X, MapPin } from "lucide-react";
import { Form, FormControl, FormItem, FormLabel } from "@/components/ui/form";
import { thirdStepSchema, StepProps, ThirdStepData } from "../types";
import type { AddressData } from "@/modules/mapbox/hooks/use-get-address";
import { Skeleton } from "@/components/ui/skeleton";
import { formatGPSCoordinates } from "@/lib/utils";
import { useGetAddress } from "@/modules/mapbox/hooks/use-get-address";
import { logger } from "@/lib/logger";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ButtonGroup } from "@/components/ui/button-group";

const MapboxComponent = dynamic(
  () => import("@/modules/mapbox/ui/components/map"),
  {
    ssr: false,
    loading: () => (
      <div className="size-full flex items-center justify-center bg-muted">
        <Skeleton className="h-full w-full" />
      </div>
    ),
  }
);

interface SearchResult {
  properties: {
    name: string;
    place_formatted: string;
  };
  geometry: {
    coordinates: [number, number];
  };
}

interface ThirdStepProps extends StepProps {
  onAddressUpdate?: (addressData: AddressData | null) => void;
}

export function ThirdStep({
  onNext,
  onBack,
  initialData,
  isSubmitting,
  onAddressUpdate,
}: ThirdStepProps) {
  // Get initial coordinates from EXIF data or form data
  const initialLongitude = initialData?.longitude;
  const initialLatitude = initialData?.latitude;
  const mapRef = useRef<MapRef>(null);

  // Manage current location state
  const [currentLocation, setCurrentLocation] = useState<{
    lat: number | null;
    lng: number | null;
  }>({
    lat: initialLatitude ?? null,
    lng: initialLongitude ?? null,
  });
  const hasLocation = currentLocation.lat != null && currentLocation.lng != null;

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const form = useForm<ThirdStepData>({
    resolver: zodResolver(thirdStepSchema),
    defaultValues: {
      latitude: initialLatitude,
      longitude: initialLongitude,
      ...initialData,
    },
    mode: "onChange",
  });

  const { handleSubmit, formState } = form;
  const { isValid } = formState;

  // Get address from coordinates using the hook
  const { data: addressData } = useGetAddress({
    lat: hasLocation ? currentLocation.lat : null,
    lng: hasLocation ? currentLocation.lng : null,
  });

  // Search for places
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(
          searchQuery
        )}&access_token=${process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}&limit=10`
      );

      if (!response.ok) {
        throw new Error("Search failed");
      }

      const data = await response.json();
      setSearchResults(data.features || []);
    } catch (error) {
      logger.error("Place search failed", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery]);

  // Auto-search when query changes (with debounce)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const debounceTimer = setTimeout(() => {
      handleSearch();
    }, 500); // 500ms delay

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, handleSearch]);

  const handleLocationChange = (lat: number, lng: number) => {
    setCurrentLocation({ lat, lng });
    form.setValue("latitude", lat, { shouldDirty: true, shouldValidate: true });
    form.setValue("longitude", lng, { shouldDirty: true, shouldValidate: true });
  };

  // Handle selecting a search result
  const handleSelectLocation = (result: SearchResult) => {
    const [lng, lat] = result.geometry.coordinates;
    handleLocationChange(lat, lng);
    setSearchQuery("");
    setSearchResults([]);
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 12, duration: 1000 });
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
  };

  // Memoize map values to reduce re-renders
  const mapValues = useMemo(() => {
    const longitude = currentLocation.lng;
    const latitude = currentLocation.lat;

    return {
      markers:
        longitude == null || latitude == null
          ? []
          : [
              {
                id: "location",
                longitude,
                latitude,
              },
            ],
      viewState: {
        longitude: longitude ?? -122.4, // Default to San Francisco
        latitude: latitude ?? 37.8,
        zoom: longitude == null || latitude == null ? 2 : 10,
      },
    };
  }, [currentLocation.lat, currentLocation.lng]);

  const onSubmit = (data: ThirdStepData) => {
    // Include current location in submitted data
    const hasCoordinates = data.latitude != null && data.longitude != null;
    onAddressUpdate?.(hasCoordinates ? addressData : null);
    onNext({
      ...data,
      latitude: hasCoordinates ? data.latitude : undefined,
      longitude: hasCoordinates ? data.longitude : undefined,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormItem>
          <FormLabel>Search for a place</FormLabel>
          {/* Search Input */}
          <div className="relative mb-2">
            <ButtonGroup>
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                aria-label="Clear search"
                onClick={handleClearSearch}
                disabled={!searchQuery || isSearching}
              >
                <X />
              </Button>
            </ButtonGroup>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <Card className="absolute z-10 w-full mt-1 p-0 shadow-lg">
                <ScrollArea className="h-[200px]">
                  <div className="p-0">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        type="button"
                        className="w-full text-left px-4 py-2 hover:bg-accent transition-colors flex items-start gap-2 border-b last:border-b-0"
                        onClick={() => handleSelectLocation(result)}
                      >
                        <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {result.properties.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {result.properties.place_formatted}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            )}
          </div>

          <FormControl>
            <div className="h-[280px] w-full overflow-hidden rounded-md border sm:h-[400px]">
              <MapboxComponent
                ref={mapRef}
                draggableMarker
                markers={mapValues.markers}
                initialViewState={mapValues.viewState}
                onMarkerDragEnd={(_, lngLat) => {
                  handleLocationChange(lngLat.lat, lngLat.lng);
                }}
              />
            </div>
          </FormControl>

          {/* Address Display */}
          <div className="mt-2 space-y-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span className="break-words text-xs">
                {currentLocation.lat != null && currentLocation.lng != null
                  ? formatGPSCoordinates(
                      currentLocation.lat,
                      currentLocation.lng
                    )
                  : "Drag the marker to set a location, or continue without one. The temporary marker is not saved."}
              </span>
            </div>
            {addressData?.features?.[0] && (
              <div className="text-xs">
                📍 {addressData.features[0].properties.place_formatted}
              </div>
            )}
          </div>
        </FormItem>

        <div className="sticky bottom-0 z-10 -mx-2 flex gap-2 bg-background/95 px-2 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0">
          <Button type="button" variant="outline" onClick={() => onBack?.({
            latitude: form.getValues("latitude"),
            longitude: form.getValues("longitude"),
          })} className="h-11 flex-1 sm:flex-none">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Button type="submit" disabled={isSubmitting || !isValid} className="h-11 flex-1 sm:flex-none">
            Next <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
