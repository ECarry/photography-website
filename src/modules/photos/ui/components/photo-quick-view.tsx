import Link from "next/link";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pencil } from "lucide-react";
import BlurImage from "@/components/blur-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";
import { formatExposureTime } from "../../lib/utils";
import type { photoGetMany } from "../../types";
import { FavoriteToggle } from "./favorite-toggle";
import { photoDateFormatter } from "./dashboard-photo-card";

interface Props {
  photo: photoGetMany[number];
  index: number;
  count: number;
  onMove: (index: number) => void;
  onClose: () => void;
  onToggleVisibility: () => void;
  isUpdating: boolean;
}

export function PhotoQuickView({
  photo,
  index,
  count,
  onMove,
  onClose,
  onToggleVisibility,
  isUpdating,
}: Props) {
  const isPublic = photo.visibility === "public";
  const title = photo.title || "Untitled photo";
  const settings = [
    photo.focalLength && `${photo.focalLength} mm`,
    photo.fNumber && `ƒ/${photo.fNumber}`,
    photo.exposureTime && `${formatExposureTime(photo.exposureTime)} s`,
    photo.iso && `ISO ${photo.iso}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92dvh] gap-0 overflow-y-auto rounded-xl p-0 sm:max-w-[min(94vw,1200px)]"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" && index > 0) onMove(index - 1);
          if (event.key === "ArrowRight" && index < count - 1)
            onMove(index + 1);
        }}
      >
        <div className="flex items-center gap-2 px-3 py-2 pr-12">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!index}
            aria-label="Previous photo"
            onClick={() => onMove(index - 1)}
          >
            <ChevronLeft />
          </Button>
          <span aria-live="polite" className="text-xs tabular-nums">
            {index + 1} / {count}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={index === count - 1}
            aria-label="Next photo"
            onClick={() => onMove(index + 1)}
          >
            <ChevronRight />
          </Button>
          <div className="ml-auto">
            <FavoriteToggle
              key={`${photo.id}-${photo.isFavorite}`}
              photoId={photo.id}
              initialValue={photo.isFavorite}
            />
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/photos/${photo.id}`}>
              <Pencil /> Edit
            </Link>
          </Button>
        </div>
        <div className="grid min-w-0 md:grid-cols-[minmax(0,1fr)_260px]">
          <div className="relative h-[48dvh] bg-black md:h-[72dvh]">
            <BlurImage
              src={keyToUrl(photo.url)}
              alt={title}
              blurhash={photo.blurData}
              fill
              sizes="(min-width: 1024px) 900px, 95vw"
              className="object-contain"
            />
          </div>
          <aside className="min-w-0 space-y-4 overflow-auto p-5 text-sm break-words text-muted-foreground md:max-h-[72dvh]">
            <DialogTitle className="text-foreground">{title}</DialogTitle>
            <div className="space-y-1">
              <p>{photo.city || photo.region}</p>
              {photo.dateTimeOriginal && (
                <p>{photoDateFormatter.format(photo.dateTimeOriginal)}</p>
              )}
              <p>
                {photo.width} × {photo.height} px
              </p>
            </div>
            {(photo.model || photo.lensModel || settings) && (
              <div className="space-y-1 border-t pt-4">
                <p className="font-medium text-foreground">{photo.model}</p>
                <p>{photo.lensModel}</p>
                <p>{settings}</p>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={isUpdating}
              onClick={onToggleVisibility}
            >
              {isPublic ? <EyeOff /> : <Eye />}
              {isPublic ? "Make private" : "Make public"}
            </Button>
            {photo.description && (
              <p className="whitespace-pre-wrap">{photo.description}</p>
            )}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
