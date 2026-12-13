import { useQueryStates } from "nuqs";
import { filtersSearchParams } from "../params";

export const usePhotosFilters = () => {
  return useQueryStates(filtersSearchParams);
};

export function hasPhotoFilters(
  filters: ReturnType<typeof usePhotosFilters>[0],
) {
  return Boolean(
    filters.search ||
    filters.city ||
    filters.visibility !== "all" ||
    filters.favorite !== "all" ||
    filters.orderBy !== "desc",
  );
}
