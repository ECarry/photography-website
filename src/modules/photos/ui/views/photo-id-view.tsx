"use client";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { formatPhotoDate } from "@/modules/cities/format-photo-date";
import { usePhotoEditor } from "../../hooks/use-photo-editor";
import { PhotoBasicFields } from "../components/photo-editor/photo-basic-fields";
import { PhotoEditorHeader } from "../components/photo-editor/photo-editor-header";
import { PhotoEditorPreview } from "../components/photo-editor/photo-editor-preview";
import { PhotoLocationFields } from "../components/photo-editor/photo-location-fields";
import { PhotoLocationMap } from "../components/photo-editor/photo-location-map";
import { CameraFields } from "../components/shared/camera-fields";

interface PhotoIdViewProps {
  id: string;
}

export const PhotoIdView = ({ id }: PhotoIdViewProps) => {
  const { data, form, onSubmit, isSubmitting } = usePhotoEditor(id);
  const takenAt = data.dateTimeOriginal
    ? formatPhotoDate(data.dateTimeOriginal)
    : null;

  return (
    <main className="min-h-full bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6 md:py-8 xl:px-8">
        <PhotoEditorHeader
          data={data}
          takenAt={takenAt}
          isSubmitting={isSubmitting}
        />
        <Form {...form}>
          <div className="mt-7 grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
            <section className="w-full rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-6">
              <div className="mb-5">
                <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
                  Photo details
                </h2>
                <p className="mt-1 text-xs text-[#8F8F8F]">
                  Update the description, camera data, and location.
                </p>
              </div>
              <form
                id="photo-edit-form"
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6 [&_input]:border-0 [&_input]:bg-[#FAFAFA] [&_input]:shadow-[0_0_0_1px_rgba(0,0,0,0.08)] [&_input]:focus-visible:ring-0 [&_textarea]:border-0 [&_textarea]:bg-[#FAFAFA] [&_textarea]:shadow-[0_0_0_1px_rgba(0,0,0,0.08)] [&_textarea]:focus-visible:ring-0 dark:[&_input]:bg-[#0A0A0A] dark:[&_textarea]:bg-[#0A0A0A]"
              >
                <PhotoBasicFields />
                <div className="@container min-w-0 space-y-5 rounded-lg bg-[#FAFAFA] p-4 dark:bg-[#0A0A0A] sm:p-5">
                  <div>
                    <h3 className="text-sm font-medium text-[#171717] dark:text-[#FAFAFA]">
                      Camera and lens
                    </h3>
                    <p className="mt-1 text-xs text-[#8F8F8F]">
                      Auto-filled from EXIF when available.
                    </p>
                  </div>
                  <CameraFields variant="editor" />
                </div>
                <PhotoLocationFields />
                <div className="sticky bottom-3 flex justify-end rounded-lg bg-white/95 p-2 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]/95">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-9 rounded-md bg-[#0072F5] px-4 text-sm font-medium text-white shadow-none hover:bg-[#005FCC]"
                  >
                    {isSubmitting ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </form>
            </section>
            <aside className="space-y-4">
              <PhotoEditorPreview data={data} takenAt={takenAt} />
              <PhotoLocationMap />
            </aside>
          </div>
        </Form>
      </div>
    </main>
  );
};
