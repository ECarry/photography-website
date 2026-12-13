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

export const LoadingStatus = () => {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 md:px-6 xl:px-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="space-y-3 p-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
              <div className="flex justify-end gap-2 border-t pt-3">
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-8 w-16 rounded-md" />
                <Skeleton className="size-8 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
