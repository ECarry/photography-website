"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_PAGE } from "@/constants";
import { useTRPC } from "@/trpc/client";
import { clearedPhotoFilters } from "../../params";
import {
  hasPhotoFilters,
  usePhotosFilters,
} from "../../hooks/use-photos-filters";
import { PhotoLibrary } from "../components/photo-library";
import { EmptyStatus, LoadingStatus } from "../components/photo-library-status";
import { PhotosListHeader } from "../components/photos-list-header";
import { PhotoPagination } from "../components/photo-pagination";
import { usePhotoLayout } from "../../hooks/use-photo-layout";

export { LoadingStatus } from "../components/photo-library-status";

export const DashboardPhotosView = () => {
  const trpc = useTRPC();
  const [filters, setFilters] = usePhotosFilters();
  const display = usePhotoLayout();
  const { data } = useQuery(
    trpc.photos.getMany.queryOptions({ ...filters }, { throwOnError: true }),
  );

  useEffect(() => {
    if (!data) return;
    const lastAvailablePage = Math.max(DEFAULT_PAGE, data.totalPages);
    if (filters.page > lastAvailablePage) {
      setFilters({ page: lastAvailablePage });
    }
  }, [data, filters.page, setFilters]);

  return (
    <main
      id="photo-collection"
      className="mx-auto w-full max-w-[1400px] scroll-mt-16 px-4 pb-8 has-[[data-bulk-bar]]:pb-24 md:px-6 xl:px-8"
    >
      <PhotosListHeader total={data?.total} {...display} />
      {!data || filters.page > Math.max(1, data.totalPages) ? (
        <LoadingStatus layout={display.layout} />
      ) : data.items.length === 0 ? (
        <EmptyStatus
          showUpload={!hasPhotoFilters(filters)}
          onClear={() => setFilters(clearedPhotoFilters)}
        />
      ) : (
        <>
          {/* A different page or filter starts a fresh selection. */}
          <PhotoLibrary
            key={JSON.stringify(filters)}
            items={data.items}
            total={data.total}
            layout={display.layout}
            offset={(filters.page - 1) * filters.pageSize}
          />
          <PhotoPagination totalPages={data.totalPages} />
        </>
      )}
    </main>
  );
};
