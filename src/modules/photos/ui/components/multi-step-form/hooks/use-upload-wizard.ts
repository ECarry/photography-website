import { useEffect, useReducer, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import type { AddressData } from "@/modules/mapbox/hooks/use-get-address";
import { useRefreshPhotoQueries } from "@/modules/photos/hooks/use-refresh-photo-queries";
import { useTRPC } from "@/trpc/client";
import { buildPhotoPayload } from "../lib/build-photo-payload";
import { createPendingUploads } from "../lib/pending-uploads";
import { initialUpload, uploadReducer } from "../lib/upload-reducer";
import {
  STEP_CONFIG,
  type PhotoFormData,
  type UploadStepProps,
} from "../types";

export function useUploadWizard(onSubmit?: (data: PhotoFormData) => void) {
  const trpc = useTRPC();
  const refresh = useRefreshPhotoQueries();
  const createPhoto = useMutation(trpc.photos.create.mutationOptions());
  const remove = useMutation(trpc.s3.deleteFile.mutationOptions());
  const [uploads] = useState(() => createPendingUploads(remove.mutateAsync));
  const [state, dispatch] = useReducer(uploadReducer, initialUpload);
  const { step, status, data, address } = state;

  useEffect(() => uploads.mount(), [uploads]);

  const onUploadSuccess: UploadStepProps["onUploadSuccess"] = (
    url,
    exif,
    imageInfo,
    deleteToken,
  ) => {
    uploads.track({ key: url, deleteToken });
    if (uploads.isMounted())
      dispatch({ type: "uploaded", url, exif, imageInfo });
  };

  async function onReupload(key: string) {
    dispatch({ type: "replace" });
    if (!(await uploads.discard(key)) && uploads.isMounted()) {
      toast.error("Could not remove the previous uploaded photo");
    }
  }

  async function save() {
    const payload = buildPhotoPayload(data, address);
    if (!payload) {
      toast.error("Upload a photo before submitting");
      return;
    }
    if (!uploads.beginSave(data.url)) return;
    dispatch({ type: "submit" });
    try {
      await createPhoto.mutateAsync(payload);
    } catch (error) {
      const removed = await uploads.rollback();
      if (!uploads.isMounted()) return;
      dispatch({ type: removed ? "replace" : "retry" });
      if (!removed) toast.error("Could not clean up the uploaded photo");
      toast.error(
        error instanceof Error ? error.message : "Failed to create photo",
      );
      return;
    }

    uploads.commit();
    try {
      await refresh();
    } catch (error) {
      logger.error("Photo queries refresh failed after creation", error);
    }
    if (!uploads.isMounted()) return;
    dispatch({ type: "complete" });
    toast.success("Photo uploaded successfully!");
    onSubmit?.({ ...data, ...payload });
  }

  function onNext(draft: Partial<PhotoFormData>) {
    if (step === STEP_CONFIG.length - 1) void save();
    else dispatch({ type: "next", step, draft });
  }

  return {
    step,
    data,
    isSubmitting: status === "submitting",
    isComplete: status === "complete",
    onUploadSuccess,
    onReupload,
    onNext,
    onBack: (draft?: Partial<PhotoFormData>) =>
      dispatch({ type: "back", step, draft }),
    onAddressUpdate: (address: AddressData) =>
      dispatch({ type: "address", address }),
    onReset: () => dispatch({ type: "reset" }),
  };
}
