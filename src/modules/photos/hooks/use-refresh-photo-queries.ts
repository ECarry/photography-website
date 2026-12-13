import { useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function useRefreshPhotoQueries() {
  const client = useQueryClient();
  const trpc = useTRPC();

  return async function refreshPhotoQueries() {
    await Promise.all([
      client.invalidateQueries(trpc.photos.getMany.queryFilter()),
      client.invalidateQueries(trpc.home.getManyLikePhotos.queryFilter()),
      client.invalidateQueries(trpc.home.getCitySets.queryFilter()),
      client.invalidateQueries(trpc.city.getMany.queryFilter()),
      client.invalidateQueries(trpc.city.getOne.queryFilter()),
      client.invalidateQueries(trpc.travel.getCitySets.queryFilter()),
      client.invalidateQueries(trpc.dashboard.getDashboardStats.queryFilter()),
      client.invalidateQueries(trpc.dashboard.getRecentPhotos.queryFilter()),
      client.invalidateQueries(
        trpc.dashboard.getPhotoMetadataSummary.queryFilter(),
      ),
    ]);
  };
}
