import { CloudUpload, ImageIcon, Upload, XIcon } from "lucide-react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ALLOWED_IMAGE_EXTENSIONS, IMAGE_SIZE_LIMIT } from "@/constants";
import { FilePreview } from "./file-preview";

interface Props {
  source: File | string;
  progress?: number;
  busy: boolean;
  failed: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
}

function onDropRejected(files: FileRejection[]) {
  const codes = new Set(
    files.flatMap(({ errors }) => errors.map(({ code }) => code)),
  );
  if (codes.has("too-many-files")) toast.error("Too many files");
  if (codes.has("file-invalid-type")) toast.error("File type is not supported");
  if (codes.has("file-too-large"))
    toast.error(
      `Choose an image smaller than ${IMAGE_SIZE_LIMIT / 1024 / 1024} MB`,
    );
}

export function FileDropzone({
  source,
  progress,
  busy,
  failed,
  onUpload,
  onRemove,
}: Props) {
  const hasImage = Boolean(source);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDropAccepted: ([file]) => {
      if (file) onUpload(file);
    },
    onDropRejected,
    disabled: busy,
    maxFiles: 1,
    multiple: false,
    maxSize: IMAGE_SIZE_LIMIT,
    noClick: true,
    noKeyboard: true,
    accept: {
      "image/*": [...ALLOWED_IMAGE_EXTENSIONS],
    },
  });
  return (
    <>
      <div
        {...getRootProps()}
        className={cn(
          "group relative overflow-hidden rounded-xl transition-all duration-200 border border-border",
          isDragActive
            ? "border-dashed border-primary bg-primary/5"
            : hasImage
              ? "border-border bg-background hover:border-primary/50"
              : "border-dashed border-muted-foreground/25 bg-muted/30 hover:border-primary hover:bg-primary/5",
        )}
      >
        <input
          {...getInputProps()}
          aria-label="Choose a cover image"
          className="sr-only"
        />

        {hasImage ? (
          <FilePreview source={source} progress={progress} />
        ) : (
          <div className="flex min-h-48 w-full flex-col items-center justify-center gap-3 p-5 text-center">
            <div className="rounded-full bg-primary/10 p-4">
              <CloudUpload className="size-8 text-primary" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Upload Cover Image</h3>
              <p className="text-sm text-muted-foreground">
                Drag and drop an image here, or click to browse
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={open}
              disabled={busy}
            >
              <ImageIcon className="mr-1 size-4" />
              Browse Files
            </Button>
          </div>
        )}
      </div>

      {hasImage && (
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={open}
            disabled={busy}
            variant="outline"
            size="sm"
            type="button"
          >
            <Upload className="size-3.5" /> Replace
          </Button>
          <Button
            onClick={onRemove}
            disabled={busy}
            variant="ghost"
            size="sm"
            type="button"
          >
            <XIcon className="size-3.5" /> {failed ? "Discard" : "Remove"}
          </Button>
        </div>
      )}
    </>
  );
}
