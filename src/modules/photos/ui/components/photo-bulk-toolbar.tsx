import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, Heart, Trash2, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { usePhotoBulkActions } from "../../hooks/use-photo-bulk-actions";

const groups = [
  {
    label: "Favorites",
    Icon: Heart,
    actions: [
      ["Add to favorites", { isFavorite: true }],
      ["Remove from favorites", { isFavorite: false }],
    ],
  },
  {
    label: "Visibility",
    Icon: Eye,
    actions: [
      ["Make public", { visibility: "public" }],
      ["Make private", { visibility: "private" }],
    ],
  },
] as const;

interface Props {
  selected: number;
  pageSize: number;
  total: number;
  offset: number;
  selectAll: (checked: boolean) => void;
  bulk: ReturnType<typeof usePhotoBulkActions>;
  updating: boolean;
}

export function PhotoBulkToolbar({
  selected,
  pageSize,
  total,
  offset,
  selectAll,
  bulk,
  updating,
}: Props) {
  const disabled = bulk.pending || updating;
  return (
    <>
      <div className="flex items-center justify-between gap-3 py-4">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
          <Checkbox
            aria-label="Select all photos on this page"
            disabled={bulk.pending}
            checked={
              selected === pageSize ? true : selected ? "indeterminate" : false
            }
            onCheckedChange={(checked) => selectAll(checked === true)}
          />
          Select all
        </label>
        <p
          className="text-xs tabular-nums text-muted-foreground"
          aria-live="polite"
        >
          {offset + 1}–{offset + pageSize} of {total.toLocaleString()}{" "}
          {total === 1 ? "photo" : "photos"}
        </p>
      </div>
      {selected > 0 && (
        <div
          role="group"
          aria-label="Selected photo actions"
          data-bulk-bar
          className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 rounded-xl border bg-background p-2 shadow-lg md:[[data-state=expanded]~*_&]:left-(--sidebar-width)"
        >
          <span
            role="status"
            className="mr-auto px-2 text-xs font-medium text-foreground"
          >
            {bulk.pending
              ? bulk.deleting
                ? "Deleting photos..."
                : "Updating photos..."
              : `${selected} selected`}
          </span>
          {groups.map(({ label, Icon, actions }) => (
            <DropdownMenu key={label}>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={label}
                >
                  <Icon />
                  <span className="hidden lg:inline">{label}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top">
                {actions.map(([name, change]) => (
                  <DropdownMenuItem
                    key={name}
                    onSelect={() => bulk.update(change)}
                  >
                    {name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ))}
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={bulk.deleteSelection}
            aria-label="Delete selected photos"
            className="text-[#E5484D] hover:bg-[#FEF2F2] hover:text-[#B4232A] dark:hover:bg-[#351B1D]"
          >
            <Trash2 />
            <span className="hidden lg:inline">Delete</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Clear selection"
            disabled={bulk.pending}
            onClick={() => selectAll(false)}
          >
            <X />
          </Button>
        </div>
      )}
    </>
  );
}
