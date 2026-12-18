import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { ImageOff } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useModal } from "@/hooks/use-modal";
import { gridLayouts, type PhotoLayout } from "../../hooks/use-photo-layout";

export const EmptyStatus = ({
  showUpload,
  onClear,
}: {
  showUpload: boolean;
  onClear: () => void;
}) => {
  const modal = useModal();

  return (
    <Empty className="min-h-[280px] rounded-xl border-0 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ImageOff />
        </EmptyMedia>
        <EmptyTitle>
          {showUpload ? "No photos yet" : "No matching photos"}
        </EmptyTitle>
        <EmptyDescription>
          {showUpload
            ? "Upload a photo to get started."
            : "Try changing your search or filters."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {showUpload ? (
          <Button
            size="sm"
            onClick={modal.onOpen}
            className="bg-[#0072F5] text-white hover:bg-[#005FCC]"
          >
            Add photo
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-[#0072F5] hover:bg-[#EBEBEB]"
          >
            Clear filters
          </Button>
        )}
      </EmptyContent>
    </Empty>
  );
};

export const LoadingStatus = ({
  layout = "Comfortable",
}: {
  layout?: PhotoLayout;
}) => {
  return (
    <div className="py-4" aria-label="Loading photos" aria-busy>
      <Skeleton className="mb-4 h-4 w-24" />
      <div
        className={`grid ${layout === "List" ? "grid-cols-1 gap-2" : gridLayouts[layout]}`}
      >
        {Array.from({ length: 12 }).map((_, index) =>
          layout === "List" ? (
            <Skeleton key={index} className="h-[72px] rounded-xl" />
          ) : (
            <div
              key={index}
              className="overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-3 p-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
};
