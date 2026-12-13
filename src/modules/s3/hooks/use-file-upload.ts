import { useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { s3Client, type AllowedUploadFolder } from "../lib/upload-client";

export function useFileUpload() {
  const trpc = useTRPC();
  const { mutateAsync: presign } = useMutation(
    trpc.s3.createPresignedUrl.mutationOptions(),
  );

  return useCallback(
    (
      file: File,
      folder: AllowedUploadFolder,
      onProgress?: (progress: number) => void,
    ) =>
      s3Client.upload({
        file,
        folder,
        onProgress,
        getUploadUrl: async (input) => {
          const { presignedUrl, key, deleteToken } = await presign({
            ...input,
            size: file.size,
          });
          return { uploadUrl: presignedUrl, publicUrl: key, deleteToken };
        },
      }),
    [presign],
  );
}
