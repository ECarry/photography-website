"use client";

import { FramedPhoto } from "@/components/framed-photo";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatExposureTime } from "@/modules/photos/lib/utils";
import { useTRPC } from "@/trpc/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Expand } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PhotoLightbox } from "../components/photo-lightbox";

interface PhotographViewProps {
  id: string;
}

export const PhotographView = ({ id }: PhotographViewProps) => {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.home.getPhotoById.queryOptions({ id }),
  );
  const isPortrait =
    data.width > 0 && data.height > 0 && data.width / data.height < 1;
  const camera = [data.make, data.model].filter(Boolean).join(" ");
  const parameters = [
    {
      label: "Captured",
      value: data.dateTimeOriginal
        ? new Date(data.dateTimeOriginal).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : null,
    },
    {
      label: "Dimensions",
      value:
        data.width > 0 && data.height > 0
          ? `${data.width} × ${data.height} px`
          : null,
    },
    { label: "Camera", value: camera || null },
    { label: "Lens", value: data.lensModel || null },
    {
      label: "Focal length",
      value: data.focalLength35mm ? `${data.focalLength35mm} mm` : null,
    },
    {
      label: "Aperture",
      value: data.fNumber ? `f/${data.fNumber}` : null,
    },
    {
      label: "Shutter speed",
      value: formatExposureTime(data.exposureTime ?? undefined) || null,
    },
    { label: "ISO", value: data.iso ? String(data.iso) : null },
  ].filter((parameter) => parameter.value);

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-[#f5f5f5] md:flex-row">
      <div className="absolute top-4 left-4 z-10">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="back"
          onClick={() => {
            if (window.history.length > 1) {
              router.back();
              return;
            }

            router.push("/");
          }}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
      </div>

      <section className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <FramedPhoto
          src={data.url}
          alt={data.title || "Framed photo"}
          blurhash={data.blurData || ""}
          width={data.width}
          height={data.height}
          sizes="(min-width: 768px) 70vw, 100vw"
          frameStyle="houseofspoils"
          className={`shrink-0 ${
            isPortrait
              ? "w-[min(130vw,120dvh)]"
              : "w-[min(105vw,140dvh)]"
          }`}
        >
          <button
            ref={trigger}
            type="button"
            aria-label="View full photo"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
          />
        </FramedPhoto>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Expand photo"
          aria-haspopup="dialog"
          className="absolute right-4 bottom-4"
          onClick={() => setOpen(true)}
        >
          <Expand />
        </Button>
        {open && (
          <PhotoLightbox
            key={id}
            trigger={trigger}
            photo={data}
            onClose={() => setOpen(false)}
          />
        )}
      </section>

      <aside className="max-h-[38dvh] shrink-0 overflow-y-auto border-t border-black/10 px-6 py-5 md:h-dvh md:max-h-none md:w-[320px] md:border-l md:border-t-0 md:px-8 md:py-12">
        <div className="mx-auto max-w-lg md:mx-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-black/45">
            Photo details
          </p>
          <h1 className="mt-2 text-lg font-medium leading-snug tracking-tight text-[#202020]">
            {data.title || "Untitled photograph"}
          </h1>
          <dl className="mt-5 divide-y divide-black/10 border-y border-black/10">
            {parameters.map(({ label, value }) => (
              <div
                key={label}
                className="flex items-start justify-between gap-4 py-3"
              >
                <dt className="shrink-0 text-xs text-black/50">{label}</dt>
                <dd className="text-right text-xs leading-relaxed text-[#202020]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </main>
  );
};

export const LoadingState = () => {
  return (
    <div className="relative flex h-dvh items-center justify-center overflow-hidden bg-[#f5f5f5]">
      <div className="w-[min(100vw,100dvh)]">
        <div className="relative aspect-square w-full">
          <Skeleton
            className="absolute"
            style={{
              left: "29.13%",
              right: "29.47%",
              top: "35.93%",
              bottom: "36.47%",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-contain bg-center bg-no-repeat"
            style={{
              backgroundImage:
                'url("/gallery-frames/houseofspoils-horizontal-black-border.png")',
            }}
          />
        </div>
      </div>
    </div>
  );
};
