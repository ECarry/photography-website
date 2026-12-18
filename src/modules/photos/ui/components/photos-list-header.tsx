"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/utils";
import {
  hasPhotoFilters,
  usePhotosFilters,
} from "../../hooks/use-photos-filters";
import type { PhotoLayout } from "../../hooks/use-photo-layout";
import { clearedPhotoFilters } from "../../params";
import { PhotosSearchFilter } from "./photos-search-filter";

const tabs = [
  ["All photos", "all", "all"],
  ["Favorites", "favorites", "all"],
  ["Public", "all", "public"],
  ["Private", "all", "private"],
] as const;

interface Props {
  total?: number;
  layout: PhotoLayout;
  setLayout: (layout: PhotoLayout) => void;
}

export function PhotosListHeader({ total, layout, setLayout }: Props) {
  const modal = useModal();
  const [filters, setFilters] = usePhotosFilters();
  const update = (values: Partial<typeof filters>) =>
    setFilters({ ...values, page: 1 });
  const active = [
    !!filters.city,
    filters.favorite !== "all",
    filters.visibility !== "all",
  ].filter(Boolean).length;

  return (
    <header className="pt-6 md:pt-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] text-muted-foreground">
            COLLECTION
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
            Photos
            {total !== undefined && (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium tracking-normal text-muted-foreground tabular-nums">
                {total.toLocaleString()}
              </span>
            )}
          </h1>
        </div>
        <Button
          onClick={modal.onOpen}
          className="mb-1 bg-[#0072F5] text-white hover:bg-[#005FCC]"
        >
          <Plus /> Add photo
        </Button>
      </div>

      <section
        aria-label="Photo tools"
        className="mt-5 flex flex-wrap items-center gap-2"
      >
        <div className="w-full sm:w-auto sm:min-w-0 sm:flex-1">
          <PhotosSearchFilter />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="gap-1.5 px-2.5 text-xs sm:px-3"
            >
              <SlidersHorizontal /> Filters
              {!!active && <span className="text-[#0072F5]">{active}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="grid gap-4 text-sm">
            <label className="grid gap-2">
              City or region
              <Input
                value={filters.city}
                maxLength={120}
                placeholder="Enter a location"
                onChange={(event) => update({ city: event.target.value })}
              />
            </label>
            <div className="grid gap-2">
              Visibility
              <Select
                value={filters.visibility}
                onValueChange={(visibility: typeof filters.visibility) =>
                  update({ visibility })
                }
              >
                <SelectTrigger
                  aria-label="Filter by visibility"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any visibility</SelectItem>
                  <SelectItem value="public">Public only</SelectItem>
                  <SelectItem value="private">Private only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              Favorites
              <Select
                value={filters.favorite}
                onValueChange={(favorite: typeof filters.favorite) =>
                  update({ favorite })
                }
              >
                <SelectTrigger
                  aria-label="Filter by favorite status"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any favorite status</SelectItem>
                  <SelectItem value="favorites">Favorites only</SelectItem>
                  <SelectItem value="not-favorites">Not favorites</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!active}
              onClick={() =>
                update({ favorite: "all", visibility: "all", city: "" })
              }
            >
              Clear filters
            </Button>
          </PopoverContent>
        </Popover>
        <Select
          value={filters.orderBy}
          onValueChange={(orderBy: typeof filters.orderBy) =>
            update({ orderBy })
          }
        >
          <SelectTrigger
            aria-label="Sort photos"
            className="gap-1.5 bg-background px-2 text-xs sm:px-3"
          >
            {filters.orderBy === "desc" ? <ArrowDown /> : <ArrowUp />}
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">Newest first</SelectItem>
            <SelectItem value="asc">Oldest first</SelectItem>
          </SelectContent>
        </Select>
        <div
          role="group"
          aria-label="Photo layout"
          className="ml-auto flex rounded-md border bg-background p-0.5 shadow-xs"
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Grid layout and density"
                aria-pressed={layout !== "List"}
                className="h-7 gap-1 px-2 aria-pressed:bg-muted"
              >
                <LayoutGrid />
                <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["Compact", "Comfortable", "Large"] as const).map((size) => (
                <DropdownMenuItem key={size} onSelect={() => setLayout(size)}>
                  {size} {layout === size && <Check className="ml-auto" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon"
            aria-label="List view"
            aria-pressed={layout === "List"}
            onClick={() => setLayout("List")}
            className="h-7 w-8 aria-pressed:bg-muted"
          >
            <List />
          </Button>
        </div>
      </section>

      <nav
        aria-label="Photo collections"
        className="mt-3 flex items-center gap-4 overflow-x-auto border-b sm:gap-6"
      >
        {tabs.map(([label, favorite, visibility]) => {
          const selected =
            filters.favorite === favorite && filters.visibility === visibility;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={selected}
              onClick={() => update({ favorite, visibility })}
              className={cn(
                "shrink-0 border-b-2 py-3 text-xs font-medium transition-colors sm:text-sm",
                selected
                  ? "border-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          );
        })}
        {hasPhotoFilters(filters) && (
          <Button
            variant="ghost"
            size="sm"
            aria-label="Reset filters"
            className="ml-auto px-1.5 text-xs text-muted-foreground"
            onClick={() => setFilters(clearedPhotoFilters)}
          >
            <X />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        )}
      </nav>
    </header>
  );
}
