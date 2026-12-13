import { MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import { useFormContext, useWatch } from "react-hook-form";
import { Skeleton } from "@/components/ui/skeleton";
import type { PhotoEditorValues } from "../../../hooks/use-photo-editor";

const MapboxComponent = dynamic(
  () => import("@/modules/mapbox/ui/components/map"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-md bg-[#F2F2F2] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#262626]">
        <Skeleton className="h-full w-full" />
      </div>
    ),
  },
);

export function PhotoLocationMap() {
  const { control, setValue } = useFormContext<PhotoEditorValues>();
  const [latitude, longitude] = useWatch({
    control,
    name: ["latitude", "longitude"],
  });
  const hasLocation = latitude != null && longitude != null;
  return (
    <section className="rounded-xl bg-white p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-5">
      <div className="mb-2 flex items-center gap-2">
        <MapPin className="size-4 text-[#8F8F8F]" />
        <h2 className="text-[14px] font-medium text-[#171717] dark:text-[#FAFAFA]">
          Location
        </h2>
      </div>
      <p className="mb-3 text-xs leading-4 text-[#8F8F8F]">
        {!hasLocation
          ? "Drag the marker to choose a location. It will be saved with your changes."
          : "Drag the marker to adjust this photo’s location."}
      </p>
      <div className="h-[240px] w-full overflow-hidden rounded-md shadow-[0_0_0_1px_rgba(0,0,0,0.08)] sm:h-[280px]">
        <MapboxComponent
          draggableMarker
          markers={
            hasLocation ? [{ id: "photo-location", latitude, longitude }] : []
          }
          initialViewState={{
            longitude: longitude ?? 0,
            latitude: latitude ?? 0,
            zoom: hasLocation ? 10 : 2,
          }}
          onMarkerDragEnd={(_, { lat, lng }) => {
            const options = { shouldDirty: true, shouldValidate: true };
            setValue("latitude", lat, options);
            setValue("longitude", lng, options);
          }}
        />
      </div>
    </section>
  );
}
