import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Photo } from "@/db/schema";

interface Props {
  data: Pick<Photo, "title" | "visibility">;
  takenAt: string | null;
  isSubmitting: boolean;
}

export function PhotoEditorHeader({ data, takenAt, isSubmitting }: Props) {
  return (
    <>
      <Link
        href="/dashboard/photos"
        className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm text-[#4D4D4D] transition-none hover:bg-[#EBEBEB] hover:text-[#171717] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#FAFAFA,0_0_0_4px_#0072F5] dark:text-[#B3B3B3] dark:hover:bg-[#262626] dark:hover:text-[#FAFAFA]"
      >
        <ArrowLeft className="size-4" />
        All photos
      </Link>
      <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] text-[#8F8F8F]">
            PHOTO EDITOR
          </p>
          <h1 className="mt-2 text-[28px] font-semibold leading-9 tracking-[-1.12px] text-[#171717] dark:text-[#FAFAFA] sm:text-[32px] sm:leading-10 sm:tracking-[-1.28px]">
            {data.title || "Untitled photo"}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#4D4D4D] dark:text-[#B3B3B3]">
            {takenAt && <span>Taken {takenAt}</span>}
            <span className="inline-flex items-center gap-1.5 text-xs">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${
                  data.visibility === "public" ? "bg-[#398E4A]" : "bg-[#8F8F8F]"
                }`}
              />
              {data.visibility === "public" ? "Public" : "Private"}
            </span>
          </div>
        </div>
        <Button
          type="submit"
          form="photo-edit-form"
          disabled={isSubmitting}
          className="h-10 w-full rounded-md bg-[#0072F5] px-4 text-sm font-medium text-white shadow-none hover:bg-[#005FCC] focus-visible:ring-2 focus-visible:ring-[#0072F5] focus-visible:ring-offset-2 sm:w-auto"
        >
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
      </header>
    </>
  );
}
