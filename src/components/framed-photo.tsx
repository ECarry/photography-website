"use client";

import { cn } from "@/lib/utils";
import BlurImage from "./blur-image";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";

interface FramedPhotoProps {
  children?: React.ReactNode;
  src: string;
  alt?: string;
  blurhash: string;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  frameStyle?: "gallery" | "houseofspoils";
}

const frameStyles = {
  gallery: {
    portrait: {
      src: "/gallery-frames/black-matted-portrait.png",
      photoWindow: {
        left: "22.25%",
        right: "22.25%",
        top: "8.25%",
        bottom: "8.125%",
      },
    },
    landscape: {
      src: "/gallery-frames/black-matted-landscape.png",
      photoWindow: {
        left: "8.125%",
        right: "8.125%",
        top: "22.5%",
        bottom: "22.375%",
      },
    },
  },
  houseofspoils: {
    portrait: {
      src: "/gallery-frames/houseofspoils-vertical-black-border.png",
      photoWindow: {
        left: "35.93%",
        right: "36.47%",
        top: "29.13%",
        bottom: "29.47%",
      },
    },
    landscape: {
      src: "/gallery-frames/houseofspoils-horizontal-black-border.png",
      photoWindow: {
        left: "29.13%",
        right: "29.47%",
        top: "35.93%",
        bottom: "36.47%",
      },
    },
  },
};

export function FramedPhoto({
  children,
  src,
  alt = "Framed photo",
  blurhash,
  width,
  height,
  className,
  sizes = "100vw",
  frameStyle = "gallery",
}: FramedPhotoProps) {
  const aspectRatio =
    width && height && width > 0 && height > 0 ? width / height : 1;
  const orientation = aspectRatio < 1 ? "portrait" : "landscape";
  const frame = frameStyles[frameStyle][orientation];

  return (
    <div
      className={cn(
        "relative isolate aspect-square w-full bg-[#f5f5f5]",
        className,
      )}
    >
      <div className="absolute overflow-hidden" style={frame.photoWindow}>
        <BlurImage
          src={keyToUrl(src)}
          alt={alt}
          blurhash={blurhash}
          fill
          sizes={sizes}
          className="object-cover"
        />
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-contain bg-center bg-no-repeat"
        style={{ backgroundImage: `url("${frame.src}")` }}
      />
    </div>
  );
}
