import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PostFormValues } from "../../schemas";

interface Props {
  editing: boolean;
  visibility: PostFormValues["visibility"];
  disabled: boolean;
  onBack: () => void;
}

export function PostEditorHeader({
  editing,
  visibility,
  disabled,
  onBack,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Back to posts"
          disabled={disabled}
          onClick={onBack}
          className="size-9 rounded-md text-[#4D4D4D] hover:bg-[#EBEBEB] hover:text-[#171717] dark:text-[#B3B3B3] dark:hover:bg-[#262626] dark:hover:text-[#FAFAFA]"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <p className="text-xs font-medium tracking-[0.08em] text-[#8F8F8F]">
            JOURNAL
          </p>
          <h1 className="mt-1 text-[28px] font-semibold leading-9 tracking-[-1.12px] text-[#171717] dark:text-[#FAFAFA] sm:text-[32px] sm:leading-10 sm:tracking-[-1.28px]">
            {editing ? "Edit story" : "New story"}
          </h1>
          <p className="mt-1 text-sm text-[#4D4D4D] dark:text-[#B3B3B3]">
            A space for the stories behind your photographs.
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-2 text-xs text-[#4D4D4D] dark:text-[#B3B3B3]">
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${
            visibility === "public" ? "bg-[#398E4A]" : "bg-[#8F8F8F]"
          }`}
        />
        {visibility === "public" ? "Public on save" : "Private draft"}
      </span>
    </div>
  );
}
