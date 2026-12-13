import BlurImage from "@/components/blur-image";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";
import { formatPhotoDate } from "@/modules/cities/format-photo-date";
import type { CityDetail } from "../../types";

export function CityCoverPreview({ cityData }: { cityData: CityDetail }) {
  const coverPhoto = cityData.photos.find(
    (photo) => photo.id === cityData.coverPhotoId,
  );
  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
            City cover
          </h2>
          <p className="mt-1 text-xs text-[#8F8F8F]">
            The public image used across your collections.
          </p>
        </div>
        {coverPhoto && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#4D4D4D] dark:text-[#B3B3B3]">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${
                coverPhoto.visibility === "public"
                  ? "bg-[#398E4A]"
                  : "bg-[#8F8F8F]"
              }`}
            />
            {coverPhoto.visibility === "public" ? "Public" : "Private"}
          </span>
        )}
      </div>
      {coverPhoto ? (
        <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-[#F2F2F2] dark:bg-[#262626]">
            <BlurImage
              src={keyToUrl(coverPhoto.url)}
              alt={coverPhoto.title || `${cityData.city} cover`}
              blurhash={coverPhoto.blurData}
              fill
              sizes="112px"
              quality={75}
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#171717] dark:text-[#FAFAFA]">
              {coverPhoto.title || "Untitled photo"}
            </p>
            <p className="mt-1 text-xs text-[#8F8F8F]">
              {coverPhoto.dateTimeOriginal
                ? formatPhotoDate(coverPhoto.dateTimeOriginal)
                : "Date not recorded"}
            </p>
            {coverPhoto.visibility !== "public" && (
              <p className="mt-2 text-xs text-[#8F8F8F]">
                This private cover is not visible on the homepage.
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="rounded-md bg-[#FAFAFA] px-3 py-4 text-sm text-[#8F8F8F] dark:bg-[#0A0A0A]">
          No cover photo is selected.
        </p>
      )}
    </section>
  );
}
