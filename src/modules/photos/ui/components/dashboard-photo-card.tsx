"use client";

import { Ellipsis, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import BlurImage from "@/components/blur-image";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";
import type { photoGetMany } from "../../types";
import { useDeletePhoto } from "./delete-photo-button";
import { FavoriteToggle } from "./favorite-toggle";

interface DashboardPhotoCardProps {
  photo: photoGetMany[number];
  selected: boolean;
  isUpdating: boolean;
  list: boolean;
  selecting: boolean;
  onPreview: () => void;
  onSelect: (selected: boolean) => void;
  onToggleVisibility: () => void;
}

export const photoDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function DashboardPhotoCard({
  photo,
  selected,
  isUpdating,
  list,
  selecting,
  onPreview,
  onSelect,
  onToggleVisibility,
}: DashboardPhotoCardProps) {
  const isPublic = photo.visibility === "public";
  const title = photo.title || "Untitled photo";
  const details =
    [
      photo.city || photo.region,
      photo.dateTimeOriginal &&
        photoDateFormatter.format(photo.dateTimeOriginal),
    ]
      .filter(Boolean)
      .join(" · ") ||
    photo.model ||
    `${photo.width} × ${photo.height}`;
  const { ConfirmDialog, handleDelete, pending } = useDeletePhoto({
    photoId: photo.id,
    photoTitle: title,
  });
  const editPath = `/dashboard/photos/${photo.id}`;

  return (
    <article
      className={cn(
        "group relative min-w-0 overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]",
        list && "flex items-center gap-2 p-2 sm:gap-4 sm:px-4",
        selected &&
          "ring-2 ring-[#0072F5] ring-offset-2 ring-offset-background",
      )}
    >
      <Checkbox
        checked={selected}
        onCheckedChange={(checked) => onSelect(checked === true)}
        aria-label={`Select ${title}`}
        className={cn(
          !list &&
            "absolute left-3 top-3 z-10 size-5 border-white/70 bg-white/90 shadow-sm dark:bg-white/90 data-[state=checked]:border-[#0072F5] data-[state=checked]:bg-[#0072F5] data-[state=checked]:text-white dark:data-[state=checked]:bg-[#0072F5]",
          !list &&
            !selecting &&
            "pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
        )}
      />
      <button
        type="button"
        aria-label={`Preview ${title}`}
        onClick={onPreview}
        className={cn(
          "relative block cursor-zoom-in overflow-hidden bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0072F5]",
          list
            ? "size-12 shrink-0 rounded-md sm:h-14 sm:w-20"
            : "aspect-[4/3] w-full",
        )}
      >
        <BlurImage
          src={keyToUrl(photo.url)}
          alt={title}
          blurhash={photo.blurData}
          fill
          className="object-cover motion-safe:group-hover:scale-[1.02] motion-safe:transition-[scale,opacity]"
          sizes={
            list
              ? "80px"
              : "(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 30vw"
          }
        />
        {!list && (
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-linear-to-t from-black/55 to-transparent px-3 pt-7 pb-2.5 text-xs font-medium text-white">
            <span
              className={cn(
                "size-1.5 rounded-full",
                isPublic ? "bg-emerald-400" : "bg-zinc-300",
              )}
            />
            {isPublic ? "Public" : "Private"}
          </span>
        )}
      </button>
      <div className={cn("min-w-0 flex-1", !list && "py-3 pl-3 pr-11")}>
        <h3 className="truncate text-sm font-medium tracking-tight">
          <Link
            href={editPath}
            title={`Edit ${title}`}
            className="hover:underline"
          >
            {title}
          </Link>
        </h3>
        <p
          className="mt-0.5 truncate text-xs text-muted-foreground"
          title={details}
        >
          {details}
        </p>
        {list && (
          <p className="text-xs text-muted-foreground sm:hidden">
            {isPublic ? "Public" : "Private"}
          </p>
        )}
      </div>
      {list && (
        <span className="hidden w-20 items-center gap-2 text-xs sm:flex">
          <span
            className={cn(
              "size-1.5 rounded-full",
              isPublic ? "bg-[#398E4A]" : "bg-zinc-400",
            )}
          />
          {isPublic ? "Public" : "Private"}
        </span>
      )}
      <div className={cn(!list && "absolute top-2 right-2")}>
        <FavoriteToggle
          key={`${photo.id}-${photo.isFavorite}`}
          photoId={photo.id}
          initialValue={photo.isFavorite}
          overlay={!list}
        />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${title}`}
            className={cn(
              "text-muted-foreground",
              !list && "absolute right-2 bottom-4",
            )}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={editPath}>
              <Pencil />
              Edit photo
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isUpdating} onSelect={onToggleVisibility}>
            {isPublic ? <EyeOff /> : <Eye />}
            {isPublic ? "Make private" : "Make public"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending}
            onSelect={handleDelete}
          >
            <Trash2 />
            Delete photo
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog />
    </article>
  );
}
