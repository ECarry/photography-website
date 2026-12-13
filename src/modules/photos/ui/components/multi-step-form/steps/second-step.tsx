import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cameraDefaults } from "@/modules/photos/lib/camera-fields";
import { CameraFields } from "../../shared/camera-fields";
import { secondStepSchema, SecondStepData, MetadataStepProps } from "../types";

export function SecondStep({
  exif,
  onNext,
  onBack,
  initialData,
  isSubmitting,
}: MetadataStepProps) {
  const form = useForm<
    z.input<typeof secondStepSchema>,
    undefined,
    SecondStepData
  >({
    resolver: zodResolver(secondStepSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      visibility: initialData?.visibility || "private",
      isFavorite: initialData?.isFavorite || false,
      ...cameraDefaults(initialData),
      latitude: initialData?.latitude,
      longitude: initialData?.longitude,
    },
    mode: "onChange",
  });

  const { handleSubmit, formState } = form;
  const { isValid } = formState;

  const onSubmit = (data: SecondStepData) => {
    onNext(data);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 sm:space-y-5 [&_input]:text-base sm:[&_input]:text-sm"
      >
        <div className="gap-6">
          <div className="space-y-6">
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
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Visibility</FormLabel>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {field.value === "public" ? "Public" : "Private"}
                      </span>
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

            {/* Camera Parameters Section */}
            <div className="@container min-w-0 space-y-5 rounded-xl border bg-muted/15 p-3 sm:p-5">
              <div>
                <h3 className="text-sm font-semibold">Camera Parameters</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {exif
                    ? "Auto-filled from EXIF data. You can edit these values."
                    : "No EXIF data found. Please fill in manually."}
                </p>
              </div>

              <CameraFields variant="upload" />
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 z-10 -mx-2 flex gap-2 bg-background/95 px-2 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0">
          <Button type="button" variant="outline" onClick={() => onBack?.(form.getValues())} className="h-11 flex-1 sm:flex-none">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Button type="submit" disabled={isSubmitting || !isValid} className="h-11 flex-1 sm:flex-none">
            Next <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
