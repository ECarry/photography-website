import { Check, Loader2, Save } from "lucide-react";
import { useFormContext } from "react-hook-form";
import type { PostFormValues } from "../../schemas";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  editing: boolean;
  visibility: PostFormValues["visibility"];
  hasSaved: boolean;
  isDirty: boolean;
  isPending: boolean;
  isUploading: boolean;
}

export function PostPublishing({
  editing,
  visibility,
  hasSaved,
  isDirty,
  isPending,
  isUploading,
}: Props) {
  const { control } = useFormContext<PostFormValues>();
  const busy = isPending || isUploading;
  const submitLabel = isPending
    ? "Saving…"
    : isUploading
      ? "Waiting for image upload…"
      : editing
        ? "Save changes"
        : visibility === "private"
          ? "Save draft"
          : "Publish story";
  return (
    <section className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EBEBEB] bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 shadow-[0_-8px_20px_rgba(0,0,0,0.04)] backdrop-blur dark:border-[#303030] dark:bg-[#171717]/95 xl:static xl:space-y-5 xl:rounded-xl xl:border-0 xl:bg-white xl:p-5 xl:shadow-[0_0_0_1px_rgba(0,0,0,0.08)] xl:backdrop-blur-none dark:xl:bg-[#171717]">
      <div className="hidden xl:block">
        <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
          Publishing
        </h2>
        <p className="mt-1 text-xs text-[#8F8F8F]">
          Choose when your story is ready to be seen.
        </p>
      </div>
      <div className="mx-auto flex w-full max-w-[1400px] items-center gap-2 xl:block xl:space-y-5">
        <FormField
          control={control}
          name="visibility"
          render={({ field }) => (
            <FormItem className="min-w-0 flex-1">
              <FormLabel className="sr-only text-sm font-medium text-[#4D4D4D] dark:text-[#B3B3B3] xl:not-sr-only">
                Visibility
              </FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={busy}
              >
                <FormControl>
                  <SelectTrigger
                    aria-label="Story visibility"
                    className="h-10 w-full min-w-0 border-0 bg-[#FAFAFA] text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#0A0A0A]"
                  >
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="private">Private · only you</SelectItem>
                  <SelectItem value="public">Public · everyone</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={busy}
          className="h-10 min-w-[132px] flex-1 rounded-md bg-[#0072F5] px-3 text-sm font-medium text-white shadow-none hover:bg-[#005FCC] xl:w-full"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          <span className="truncate">{submitLabel}</span>
        </Button>
      </div>
      <div
        role="status"
        className="hidden xl:flex items-center justify-center gap-1.5 text-xs text-[#8F8F8F]"
      >
        {isDirty ? (
          "Unsaved changes"
        ) : hasSaved ? (
          <>
            <Check className="size-3.5" /> All changes saved
          </>
        ) : editing ? (
          "No unsaved changes"
        ) : (
          "Not saved yet"
        )}
        <span aria-hidden="true">·</span>
        <span>⌘ / Ctrl + S</span>
      </div>
    </section>
  );
}
