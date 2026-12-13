import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { usePhotoBulkActions } from "../../hooks/use-photo-bulk-actions";

const actions = [
  ["Make public", { visibility: "public" }],
  ["Make private", { visibility: "private" }],
  ["Favorite", { isFavorite: true }],
  ["Unfavorite", { isFavorite: false }],
] as const;

interface Props {
  selected: number;
  pageSize: number;
  total: number;
  selectAll: (checked: boolean) => void;
  bulk: ReturnType<typeof usePhotoBulkActions>;
  updating: boolean;
}

export function PhotoBulkToolbar({
  selected,
  pageSize,
  total,
  selectAll,
  bulk,
  updating,
}: Props) {
  const disabled = bulk.pending || updating;
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            aria-label="Select all photos on this page"
            disabled={bulk.pending}
            checked={
              selected === pageSize ? true : selected ? "indeterminate" : false
            }
            onCheckedChange={(checked) => selectAll(checked === true)}
          />
          <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
            Photo library
          </h2>
        </div>
        <p className="text-xs tabular-nums text-[#8F8F8F]">
          {total.toLocaleString()} results
        </p>
      </div>
      {selected > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]">
          <span
            role="status"
            className="mr-2 text-sm font-medium text-[#171717] dark:text-[#FAFAFA]"
          >
            {bulk.pending
              ? bulk.deleting
                ? "Deleting photos..."
                : "Updating photos..."
              : `${selected} selected`}
          </span>
          {actions.map(([label, change]) => (
            <Button
              key={label}
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={() => bulk.update(change)}
              className="text-[#4D4D4D] hover:bg-[#EBEBEB] hover:text-[#171717] dark:text-[#B3B3B3] dark:hover:bg-[#262626] dark:hover:text-[#FAFAFA]"
            >
              {label}
            </Button>
          ))}
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={bulk.deleteSelection}
            className="text-[#E5484D] hover:bg-[#FEF2F2] hover:text-[#B4232A] dark:hover:bg-[#351B1D]"
          >
            Delete
          </Button>
        </div>
      )}
    </>
  );
}
