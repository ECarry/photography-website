import { Camera } from "lucide-react";
import BlurImage from "@/components/blur-image";
import type { Photo } from "@/db/schema";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";

interface Props {
  data: Pick<Photo, "title" | "width" | "height" | "url" | "blurData">;
  takenAt: string | null;
}

export function PhotoEditorPreview({ data, takenAt }: Props) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Camera className="size-4 text-[#8F8F8F]" />
          <h2 className="text-[14px] font-medium text-[#171717] dark:text-[#FAFAFA]">
            Preview
          </h2>
        </div>
        <span className="text-xs tabular-nums text-[#8F8F8F]">
          {data.width} × {data.height}
        </span>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-[#F2F2F2] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#262626]">
        <BlurImage
          src={keyToUrl(data.url)}
          alt={data.title || "Photo preview"}
          blurhash={data.blurData}
          fill
          sizes="(max-width: 1279px) calc(100vw - 32px), (max-width: 1535px) 40vw, 560px"
          quality={75}
          className="object-contain"
        />
      </div>
      <p className="mt-3 truncate text-sm font-medium text-[#171717] dark:text-[#FAFAFA]">
        {data.title || "Untitled photo"}
      </p>
      <p className="mt-1 text-xs text-[#8F8F8F]">
        {takenAt ? `Taken ${takenAt}` : "No capture date recorded"}
      </p>
    </section>
  );
}
