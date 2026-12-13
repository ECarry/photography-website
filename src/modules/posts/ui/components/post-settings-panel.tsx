import { useFormContext } from "react-hook-form";
import type { PostFormValues } from "../../schemas";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FileUploader from "@/modules/s3/ui/components/file-uploader";
import { TagsInput } from "./tags-input";

interface Props {
  editing: boolean;
  disabled: boolean;
  onUploadStateChange: (uploading: boolean) => void;
}

export function PostSettingsPanel({
  editing,
  disabled,
  onUploadStateChange,
}: Props) {
  const { control } = useFormContext<PostFormValues>();
  return (
    <div className="space-y-5 rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]">
      <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
        Story details
      </h2>
      <FormField
        control={control}
        name="coverImage"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Cover image</FormLabel>
            <FileUploader
              onUploadSuccess={field.onChange}
              onUploadStateChange={onUploadStateChange}
              onRemove={() => field.onChange("")}
              disabled={disabled}
              folder="posts"
              value={field.value}
            />
            <FormDescription className="text-xs text-[#8F8F8F]">
              The first impression of your story.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Excerpt</FormLabel>
            <FormControl>
              <Textarea
                placeholder="A short introduction to your story…"
                className="min-h-24 resize-y"
                {...field}
              />
            </FormControl>
            <FormDescription className="text-xs text-[#8F8F8F]">
              A brief summary for your readers.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="slug"
        render={({ field }) => (
          <FormItem>
            <FormLabel>URL slug</FormLabel>
            <FormControl>
              <Input placeholder="your-story-url" {...field} />
            </FormControl>
            <FormDescription className="break-all font-mono text-xs text-[#8F8F8F]">
              /blog/{field.value || "your-story-url"}
              {editing && " · Changing this will change the article link."}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="tags"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Tags</FormLabel>
            <TagsInput value={field.value} onChange={field.onChange} />
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
