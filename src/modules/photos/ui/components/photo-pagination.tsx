import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PHOTO_PAGE_SIZES } from "@/constants";
import { usePhotosFilters } from "../../hooks/use-photos-filters";

function pageNumbers(page: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, total];
  if (page >= total - 3)
    return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, page - 1, page, page + 1, null, total];
}

export function PhotoPagination({ totalPages }: { totalPages: number }) {
  const [{ page, pageSize }, setFilters] = usePhotosFilters();
  function go(next: number, size = pageSize) {
    setFilters({ page: next, pageSize: size });
    document.getElementById("photo-collection")?.scrollIntoView();
  }
  return (
    <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <Select
        value={String(pageSize)}
        onValueChange={(value) => {
          const size = PHOTO_PAGE_SIZES.find((n) => String(n) === value);
          if (size) go(1, size);
        }}
      >
        <SelectTrigger
          aria-label="Photos per page"
          className="bg-background text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PHOTO_PAGE_SIZES.map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n} per page
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {totalPages > 1 && (
        <nav
          aria-label="Photo pages"
          className="flex items-center gap-1 text-xs tabular-nums"
        >
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="px-2 sm:hidden">
            {page} / {totalPages}
          </span>
          {pageNumbers(page, totalPages).map((n, i) =>
            n === null ? (
              <span key={`gap-${i}`} className="hidden px-2 sm:inline">
                …
              </span>
            ) : (
              <Button
                key={n}
                size="sm"
                variant={n === page ? "default" : "ghost"}
                aria-current={n === page ? "page" : undefined}
                className="hidden min-w-8 px-2 sm:inline-flex"
                onClick={() => go(n)}
              >
                {n}
              </Button>
            ),
          )}
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Next page"
            disabled={page === totalPages}
            onClick={() => go(page + 1)}
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </footer>
  );
}
