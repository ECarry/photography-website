import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import type { DiscoverPhotoDetails } from "@/modules/discover/types";

const galleryDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function PhotoPreview({ photo }: { photo: DiscoverPhotoDetails }) {
  return (
    <Link
      href={`/p/${photo.id}`}
      aria-label={`View ${photo.title || "photo"}`}
      className="group min-w-0"
    >
      <FramedPhoto
        src={photo.url}
        alt={photo.title || "Photo"}
        width={photo.width}
        height={photo.height}
        blurhash={photo.blurData || ""}
        sizes="(max-width: 639px) 28vw, 18vw"
        className="bg-muted"
      />
      <div className="mx-auto mt-1.5 max-w-[220px] px-1 text-center">
        <p className="line-clamp-1 text-xs font-medium text-[#292929] dark:text-[#FAFAFA]">
          {photo.title || "Untitled photograph"}
        </p>
        {photo.dateTimeOriginal && (
          <time
            dateTime={photo.dateTimeOriginal.toISOString()}
            className="mt-1 block text-[10px] text-[#8F8F8F]"
          >
            {galleryDateFormatter.format(photo.dateTimeOriginal)}
          </time>
        )}
      </div>
    </Link>
  );
}
