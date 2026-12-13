"use client";

import { IMAGE_SIZE_LIMIT } from "@/constants";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  useCoverUpload,
  type FileUploaderProps,
} from "../../hooks/use-cover-upload";
import { FileDropzone } from "./file-dropzone";

export default function FileUploader(props: FileUploaderProps) {
  const { cover, attempt, busy, start, remove } = useCoverUpload(props);
  return (
    <div className="w-full max-w-2xl space-y-4">
      <FileDropzone
        source={attempt?.file ?? cover.file ?? cover.key}
        progress={
          attempt?.status === "uploading" ? attempt.progress : undefined
        }
        failed={attempt?.status === "failed"}
        busy={busy}
        onUpload={start}
        onRemove={remove}
      />
      <p className="text-xs text-muted-foreground">
        JPG, PNG, WebP, AVIF, HEIC / HEIF · Max {IMAGE_SIZE_LIMIT / 1024 / 1024}{" "}
        MB
      </p>
      {attempt?.status === "failed" && (
        <Alert variant="destructive" className="mt-2">
          <AlertTitle>Upload failed</AlertTitle>
          <AlertDescription>
            <p>
              Your previous cover has not been changed. Retry or choose another
              image.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => start(attempt.file)}
            >
              Retry upload
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
