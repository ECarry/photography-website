import { CityPhotoCard } from "../components/city-photo-card";
import { useCityCover } from "../../hooks/use-city-cover";
import { useCityPhotoUpdate } from "../../hooks/use-city-photo-update";
import type { CityDetail } from "../../types";

export function CityPhotoGrid({ cityData }: { cityData: CityDetail }) {
  const cover = useCityCover(cityData);
  const photos = useCityPhotoUpdate(cityData.city);
  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.6px] text-[#171717] dark:text-[#FAFAFA]">
            Photos
          </h2>
          <p className="mt-1 text-sm text-[#8F8F8F]">
            Set a public cover, update visibility, or mark favorites.
          </p>
        </div>
        <span className="text-xs tabular-nums text-[#8F8F8F]">
          {cityData.photos.length.toLocaleString()} photos
        </span>
      </div>
      {cityData.photos.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-[1px] gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {cityData.photos.map((photo) => (
            <CityPhotoCard
              key={photo.id}
              photo={photo}
              city={cityData.city}
              isCoverPhoto={photo.id === cityData.coverPhotoId}
              isCoverMutationPending={cover.isPending}
              isPhotoMutationPending={photos.isPending}
              onSetCover={cover.setCover}
              onToggleVisibility={photos.toggleVisibility}
              onToggleFavorite={photos.toggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-white px-6 py-12 text-center shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]">
          <p className="text-sm text-[#8F8F8F]">
            No photos are currently assigned to this city.
          </p>
        </div>
      )}
    </section>
  );
}
