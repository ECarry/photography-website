"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRefreshPhotoQueries } from "../../hooks/use-refresh-photo-queries";

interface FavoriteToggleProps {
  photoId: string;
  initialValue: boolean;
  overlay?: boolean;
}

export function FavoriteToggle({
  photoId,
  initialValue,
  overlay,
}: FavoriteToggleProps) {
  const [isFavorite, setIsFavorite] = useState(initialValue);
  const trpc = useTRPC();
  const refresh = useRefreshPhotoQueries();

  const updatePhoto = useMutation(
    trpc.photos.update.mutationOptions({ onSuccess: refresh }),
  );

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row click if table has row click handler

    const newValue = !isFavorite;

    // Optimistic update
    setIsFavorite(newValue);

    updatePhoto.mutate(
      {
        id: photoId,
        isFavorite: newValue,
      },
      {
        onError: (error) => {
          // Revert on error
          setIsFavorite(!newValue);
          toast.error(error.message || "Failed to update favorite status");
        },
      },
    );
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      disabled={updatePhoto.isPending}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
      className={cn(
        "h-8 w-8 transition-colors",
        overlay &&
          "rounded-full bg-black/40 text-white backdrop-blur-md hover:bg-black/60 hover:text-white dark:hover:bg-black/60",
        isFavorite && "text-red-500 hover:text-red-600",
        overlay &&
          isFavorite &&
          "bg-white/95 hover:bg-white dark:hover:bg-white",
      )}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart
        className={cn("size-6 transition-all", isFavorite && "fill-current")}
      />
    </Button>
  );
}
