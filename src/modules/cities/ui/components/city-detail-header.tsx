import { ArrowLeft, MapPin, Image as ImageIcon } from "lucide-react";
import Link from "next/link";
import type { CityDetail } from "../../types";

export function CityDetailHeader({ cityData }: { cityData: CityDetail }) {
  const publicPhotoCount = cityData.photos.filter(
    (photo) => photo.visibility === "public",
  ).length;
  return (
    <>
      <Link
        href="/dashboard/cities"
        className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm text-[#4D4D4D] transition-none hover:bg-[#EBEBEB] hover:text-[#171717] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#FAFAFA,0_0_0_4px_#0072F5] dark:text-[#B3B3B3] dark:hover:bg-[#262626] dark:hover:text-[#FAFAFA]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All cities
      </Link>

      <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] text-[#8F8F8F]">
            CITY COLLECTION
          </p>
          <h1 className="mt-2 text-[28px] font-semibold leading-9 tracking-[-1.12px] text-[#171717] dark:text-[#FAFAFA] sm:text-[32px] sm:leading-10 sm:tracking-[-1.28px]">
            {cityData.city}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#4D4D4D] dark:text-[#B3B3B3]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4 text-[#8F8F8F]" />
              {cityData.country}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon aria-hidden="true" className="size-4 text-[#8F8F8F]" />
              {cityData.photoCount.toLocaleString()} photos
            </span>
            <span className="text-xs text-[#8F8F8F]">
              {publicPhotoCount} public
            </span>
          </div>
        </div>
      </header>
    </>
  );
}
