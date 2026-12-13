import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { cityQueries } from "../lib/city-query-utils";
import type { CityDetail } from "../types";

export function useCityCover(cityData: CityDetail) {
  const trpc = useTRPC();
  const queries = cityQueries(useQueryClient(), trpc, cityData.city);
  const updateCoverPhoto = useMutation(
    trpc.city.updateCoverPhoto.mutationOptions({
      onMutate: queries.setCover,
      onError: (error, _variables, rollback) => {
        rollback?.();
        toast.error(error.message || "Failed to update city cover photo");
      },
      onSuccess: () => {
        toast.success("City cover photo updated");
      },
      onSettled: queries.invalidate,
    }),
  );
  const handleSetCover = (photoId: string) => {
    if (cityData.coverPhotoId === photoId) return;
    const photo = cityData.photos.find((item) => item.id === photoId);
    if (photo?.visibility !== "public") return;
    updateCoverPhoto.mutate({ cityId: cityData.id, photoId });
  };
  return { setCover: handleSetCover, isPending: updateCoverPhoto.isPending };
}
