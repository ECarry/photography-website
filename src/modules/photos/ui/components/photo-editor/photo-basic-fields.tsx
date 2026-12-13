import { useFormContext } from "react-hook-form";
import type { PhotoEditorValues } from "../../../hooks/use-photo-editor";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export function PhotoBasicFields() {
  const form = useFormContext<PhotoEditorValues>();
  return (
    <>
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Title</FormLabel>
            <FormControl>
              <Input {...field} placeholder="Photo title" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                rows={5}
                className="resize-none"
                placeholder="Photo description"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="visibility"
          render={({ field }) => (
            <FormItem className="flex items-center justify-between rounded-lg bg-[#FAFAFA] px-4 py-3 dark:bg-[#0A0A0A]">
              <div className="flex items-center justify-between gap-4">
                <FormLabel>Visibility</FormLabel>
                <div className="flex items-center gap-2 text-sm text-[#4D4D4D] dark:text-[#B3B3B3]">
                  <span>{field.value === "public" ? "Public" : "Private"}</span>
                  <FormControl>
                    <Switch
                      checked={field.value === "public"}
                      onCheckedChange={(checked) =>
                        field.onChange(checked ? "public" : "private")
                      }
                    />
                  </FormControl>
                </div>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isFavorite"
          render={({ field }) => (
            <FormItem className="flex items-center justify-between rounded-lg bg-[#FAFAFA] px-4 py-3 dark:bg-[#0A0A0A]">
              <FormLabel>Favorite</FormLabel>
              <FormControl>
                <Switch
                  checked={field.value ?? false}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
