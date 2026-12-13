import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { cityQueries } from "../lib/city-query-utils";
import type { CityPhoto } from "../types";

export function useCityPhotoUpdate(city: string) {
  const trpc = useTRPC();
  const client = useQueryClient();
  const queries = cityQueries(client, trpc, city);
  const updatePhoto = useMutation(
    trpc.photos.update.mutationOptions({
      onMutate: queries.updatePhoto,
      onError: (error, _variables, rollback) => {
        rollback?.();
        toast.error(error.message || "Failed to update photo");
      },
      onSuccess: (_photo, variables) => {
        if (variables.visibility !== undefined) {
          toast.success(
            variables.visibility === "public"
              ? "Photo is now public"
              : "Photo is now private",
          );
        } else if (variables.isFavorite !== undefined) {
          toast.success(
            variables.isFavorite
              ? "Added to favorites"
              : "Removed from favorites",
          );
        }
      },
      onSettled: async () => {
        await Promise.all([
          queries.invalidate(),
          client.invalidateQueries(trpc.photos.getMany.queryFilter()),
          client.invalidateQueries(trpc.home.getManyLikePhotos.queryFilter()),
        ]);
      },
    }),
  );

  function toggleVisibility(photo: CityPhoto) {
    updatePhoto.mutate({
      id: photo.id,
      visibility: photo.visibility === "public" ? "private" : "public",
    });
  }
  function toggleFavorite(photo: CityPhoto) {
    updatePhoto.mutate({ id: photo.id, isFavorite: !photo.isFavorite });
  }
  return { toggleVisibility, toggleFavorite, isPending: updatePhoto.isPending };
}
