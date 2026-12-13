import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import type { AllowedUploadFolder } from "../lib/upload-client";
import { useFileUpload } from "./use-file-upload";

export interface FileUploaderProps {
  onUploadSuccess?: (key: string) => void;
  folder?: AllowedUploadFolder;
  value?: string;
  disabled?: boolean;
  onUploadStateChange?: (uploading: boolean) => void;
  onRemove?: () => void;
}

interface Cover {
  key: string;
  file?: File;
  deleteToken?: string;
}

type Attempt =
  | { status: "uploading"; file: File; progress: number }
  | { status: "failed"; file: File };

export function useCoverUpload({
  folder = "uploads",
  value = "",
  disabled = false,
  onUploadSuccess,
  onUploadStateChange,
  onRemove,
}: FileUploaderProps) {
  const upload = useFileUpload();
  const trpc = useTRPC();
  const deleteFile = useMutation(trpc.s3.deleteFile.mutationOptions());
  const locked = useRef(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [cover, setCover] = useState<Cover>({ key: value });
  const [previousValue, setPreviousValue] = useState(value);

  // Keep the local preview when the parent echoes a successful upload.
  if (previousValue !== value) {
    setPreviousValue(value);
    if (value !== cover.key) {
      setCover({ key: value });
      setAttempt(null);
    }
  }

  const busy =
    disabled || attempt?.status === "uploading" || deleteFile.isPending;

  async function start(file: File) {
    if (busy || locked.current) return;
    locked.current = true;
    setAttempt({ status: "uploading", file, progress: 0 });
    onUploadStateChange?.(true);
    try {
      const { publicUrl: key, deleteToken } = await upload(
        file,
        folder,
        (progress) => setAttempt({ status: "uploading", file, progress }),
      );
      setCover({ file, key, deleteToken });
      setAttempt(null);
      onUploadSuccess?.(key);
      toast.success("File uploaded successfully");
    } catch (error) {
      setAttempt({ status: "failed", file });
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Failed to upload ${file.name}: ${message}`);
    } finally {
      locked.current = false;
      onUploadStateChange?.(false);
    }
  }

  async function remove() {
    if (busy || locked.current) return;
    if (attempt?.status === "failed") {
      setAttempt(null);
      return;
    }
    if (!cover.key) return;
    if (onRemove) {
      setCover({ key: "" });
      onRemove();
      return;
    }
    if (
      !window.confirm(
        "Permanently delete this image from storage? This cannot be undone.",
      )
    )
      return;

    locked.current = true;
    try {
      await deleteFile.mutateAsync({
        key: cover.key,
        deleteToken: cover.deleteToken,
      });
      setCover({ key: "" });
      onUploadSuccess?.("");
      toast.success("File deleted successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete file",
      );
    } finally {
      locked.current = false;
    }
  }

  return { cover, attempt, busy, start, remove };
}
