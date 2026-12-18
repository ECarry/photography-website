"use client";

import { useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { DataPagination } from "@/components/data-pagination";
import { DEFAULT_PAGE } from "@/constants";
import { useTRPC } from "@/trpc/client";
import { clearedPhotoFilters } from "../../params";
import {
  hasPhotoFilters,
  usePhotosFilters,
} from "../../hooks/use-photos-filters";
import { PhotoLibrary } from "../components/photo-library";
import { EmptyStatus } from "../components/photo-library-status";

export { LoadingStatus } from "../components/photo-library-status";

export const DashboardPhotosView = () => {
  const trpc = useTRPC();
  const [filters, setFilters] = usePhotosFilters();
  const { data } = useSuspenseQuery(
    trpc.photos.getMany.queryOptions({ ...filters }),
  );

  useEffect(() => {
    const lastAvailablePage = Math.max(DEFAULT_PAGE, data.totalPages);
    if (filters.page > lastAvailablePage) {
      setFilters({ page: lastAvailablePage });
    }
  }, [data.totalPages, filters.page, setFilters]);

  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 md:px-6 xl:px-8">
      {data.items.length === 0 ? (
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
          />
          <DataPagination
            page={filters.page}
            totalPages={data.totalPages}
            onPageChange={(page) => {
              setFilters({ page });
            }}
          />
        </>
      )}
    </main>
  );
};
