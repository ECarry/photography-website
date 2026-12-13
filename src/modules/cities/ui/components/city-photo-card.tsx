"use client";

import {
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  ImagePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FramedPhoto } from "@/components/framed-photo";
import type { CityPhoto } from "../../types";
import { formatPhotoDate } from "@/modules/cities/format-photo-date";

interface CityPhotoCardProps {
  photo: CityPhoto;
  city: string;
  isCoverPhoto: boolean;
  isCoverMutationPending: boolean;
  isPhotoMutationPending: boolean;
  onSetCover: (photoId: string) => void;
  onToggleVisibility: (photo: CityPhoto) => void;
  onToggleFavorite: (photo: CityPhoto) => void;
}

export function CityPhotoCard({
  photo,
  city,
  isCoverPhoto,
  isCoverMutationPending,
  isPhotoMutationPending,
  onSetCover,
  onToggleVisibility,
  onToggleFavorite,
}: CityPhotoCardProps) {
  const isPublicPhoto = photo.visibility === "public";
  const coverLabel = isCoverPhoto
    ? isPublicPhoto
      ? "Current public cover photo"
      : "Current cover is private; choose a public photo"
    : isPublicPhoto
      ? "Set as city cover"
      : "Private photos cannot be city covers";
  const visibilityLabel =
    isCoverPhoto && isPublicPhoto
      ? "Choose another cover before making this photo private"
      : isPublicPhoto
        ? "Make photo private"
        : "Make photo public";

  return (
    <article className="group min-w-0">
      <div className="relative aspect-[4/5] w-full bg-muted">
        <FramedPhoto
          src={photo.url}
          alt={photo.title || `${city} photo`}
          blurhash={photo.blurData}
          width={photo.width}
          height={photo.height}
          className="absolute left-1/2 top-1/2 w-[94%] -translate-x-1/2 -translate-y-1/2 bg-transparent"
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
        />

        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onSetCover(photo.id)}
            disabled={isCoverMutationPending || !isPublicPhoto}
            aria-label={coverLabel}
            aria-pressed={isCoverPhoto}
            title={coverLabel}
            className={`size-8 rounded-full bg-white text-[#171717] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] hover:bg-[#F2F2F2] ${
              isCoverPhoto ? "text-[#0072F5]" : ""
            }`}
          >
            {isCoverPhoto ? (
              <ImageIcon className="size-3.5" />
            ) : (
              <ImagePlus className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onToggleVisibility(photo)}
            disabled={
              isPhotoMutationPending || (isCoverPhoto && isPublicPhoto)
            }
            aria-label={visibilityLabel}
            title={visibilityLabel}
            className="size-8 rounded-full bg-white text-[#171717] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] hover:bg-[#F2F2F2]"
          >
            {isPublicPhoto ? (
              <Eye className="size-3.5" />
            ) : (
              <EyeOff className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onToggleFavorite(photo)}
            disabled={isPhotoMutationPending}
            aria-label={
              photo.isFavorite ? "Remove from favorites" : "Add to favorites"
            }
            aria-pressed={photo.isFavorite}
            title={
              photo.isFavorite ? "Remove from favorites" : "Add to favorites"
            }
            className={`size-8 rounded-full bg-white text-[#171717] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] hover:bg-[#F2F2F2] ${
              photo.isFavorite ? "text-[#E5484D]" : ""
            }`}
          >
            <Heart
              className={
                photo.isFavorite ? "size-3.5 fill-current" : "size-3.5"
              }
            />
          </Button>
        </div>
      </div>

      <div className="mx-auto mt-1.5 max-w-[220px] px-1 text-center">
        <h3 className="line-clamp-1 text-xs font-medium text-[#292929] dark:text-[#FAFAFA]">
          {photo.title || "Untitled photo"}
        </h3>
        {photo.dateTimeOriginal && (
          <time
            dateTime={photo.dateTimeOriginal.toISOString()}
            className="mt-1 block text-[10px] text-[#8F8F8F]"
          >
            {formatPhotoDate(photo.dateTimeOriginal)}
          </time>
        )}
        <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] text-[#8F8F8F]">
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${
              isPublicPhoto ? "bg-[#398E4A]" : "bg-[#8F8F8F]"
            }`}
          />
          {isPublicPhoto ? "Public" : "Private"}
        </span>
      </div>
    </article>
  );
}
