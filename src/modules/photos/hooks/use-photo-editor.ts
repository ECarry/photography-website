import { photosUpdateSchema } from "@/db/schema";
import { useTRPC } from "@/trpc/client";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { cameraDefaults, cameraSchema } from "../lib/camera-fields";
import { resolvePhotoLocation } from "../lib/photo-location";

const formSchema = photosUpdateSchema.extend(cameraSchema.shape);
export type PhotoEditorValues = z.infer<typeof formSchema>;

export function usePhotoEditor(id: string) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(
    trpc.photos.getOne.queryOptions({
      id,
    }),
  );

  const updateMutation = useMutation(
    trpc.photos.update.mutationOptions({
      onSuccess: async (updatedPhoto) => {
        queryClient.setQueryData(
          trpc.photos.getOne.queryKey({ id: updatedPhoto.id }),
          updatedPhoto,
        );
        await Promise.all([
          queryClient.invalidateQueries(trpc.photos.getMany.queryOptions({})),
          queryClient.invalidateQueries(
            trpc.home.getCitySets.queryOptions({ limit: 9 }),
          ),
          queryClient.invalidateQueries(trpc.city.getMany.queryOptions()),
          queryClient.invalidateQueries(
            trpc.dashboard.getDashboardStats.queryOptions(),
          ),
        ]);
        toast.success("Photo updated successfully");
      },
      onError: (error) => {
        toast.error(error.message || "Failed to update photo");
      },
    }),
  );

  const form = useForm<PhotoEditorValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: data.id,
      title: data.title ?? "",
      description: data.description ?? "",
      visibility: data.visibility ?? "private",
      isFavorite: data.isFavorite ?? false,
      latitude: data.latitude ?? undefined,
      longitude: data.longitude ?? undefined,
      ...cameraDefaults(data),
    },
  });

  async function onSubmit(values: PhotoEditorValues) {
    let location;
    try {
      location = await resolvePhotoLocation(data, values);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Could not resolve this location: ${error.message}`
          : "Could not resolve this location",
      );
      return;
    }
    updateMutation.mutate({ ...values, ...location, id: data.id });
  }

  return {
    data,
    form,
    onSubmit,
    isSubmitting: form.formState.isSubmitting || updateMutation.isPending,
  };
}
