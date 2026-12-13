import dynamic from "next/dynamic";
import { FileText } from "lucide-react";
import { useFormContext } from "react-hook-form";
import type { PostFormValues } from "../../schemas";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { generateSlug } from "../../lib/utils";

const TiptapEditor = dynamic(() => import("@/components/editor"), {
  ssr: false,
  loading: () => (
    <div className="min-h-96 animate-pulse rounded-md bg-[#F2F2F2] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#262626]" />
  ),
});

interface Props {
  editing: boolean;
  disabled: boolean;
  onUploadStateChange: (uploading: boolean) => void;
}

export function PostContentEditor({
  editing,
  disabled,
  onUploadStateChange,
}: Props) {
  const form = useFormContext<PostFormValues>();
  return (
    <div className="min-w-0 space-y-6">
      <div className="rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Story title</FormLabel>
              <FormControl>
                <Input
                  placeholder="Give your story a title…"
                  className="h-auto border-0 bg-transparent px-0 py-3 text-[24px] font-semibold tracking-[-0.8px] shadow-none focus-visible:ring-0 md:text-[28px]"
                  {...field}
                  onChange={(event) => {
                    const slug = form.getValues("slug");
                    if (
                      !editing &&
                      (!slug || slug === generateSlug(field.value))
                    ) {
                      form.setValue("slug", generateSlug(event.target.value), {
                        shouldDirty: true,
                      });
                    }
                    field.onChange(event);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <div className="rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-6 [&_.story-editor]:rounded-md [&_.story-editor]:border-0 [&_.story-editor]:shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem className="min-w-0 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <FormLabel className="flex items-center gap-2 text-sm font-medium text-[#171717] dark:text-[#FAFAFA]">
                  <FileText className="size-4 text-[#8F8F8F]" />
                  Story content
                </FormLabel>
                <span className="hidden text-xs text-[#8F8F8F] sm:inline">
                  Select text to format
                </span>
              </div>
              <TiptapEditor
                content={field.value || ""}
                onChange={field.onChange}
                disabled={disabled}
                onUploadStateChange={onUploadStateChange}
              />
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
