import { useCallback, useState } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { keyToUrl } from "../../lib/key-to-url";

interface Props {
  source: File | string;
  progress?: number;
}

export function FilePreview({ source, progress }: Props) {
  const [loaded, setLoaded] = useState<File | string | null>(null);
  const imageLoading = loaded !== source;
  // Bind the object URL to the mounted image, not to the upload request.
  const previewRef = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image || typeof source === "string") return;
      const url = URL.createObjectURL(source);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [source],
  );

  return (
    <div className="relative aspect-video w-full">
      {imageLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted animate-pulse">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="size-5" />
            <span className="text-sm">Loading image...</span>
          </div>
        </div>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element -- local object URLs and remote covers share this element */}
      <img
        ref={previewRef}
        src={typeof source === "string" ? keyToUrl(source) : undefined}
        alt="Preview"
        className={cn(
          "h-full w-full object-cover transition-opacity duration-300",
          imageLoading ? "opacity-0" : "opacity-100",
        )}
        onLoad={() => setLoaded(source)}
        onError={() => setLoaded(source)}
      />

      {progress !== undefined && (
        <div
          role="progressbar"
          aria-label="Cover image upload"
          aria-valuenow={progress}
          className="absolute inset-0 flex items-center justify-center bg-black/40"
        >
          <div className="relative">
            <svg className="size-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-white/20"
              />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 28}`}
                strokeDashoffset={`${2 * Math.PI * 28 * (1 - progress / 100)}`}
                className="text-white transition-all duration-300"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
