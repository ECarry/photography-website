import { useLayoutEffect, useRef } from "react";
import BlurImage from "@/components/blur-image";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";

export interface TilePhoto {
  id: string;
  url: string;
  title: string;
  blurData: string;
}

interface Props {
  photo: TilePhoto;
  incoming?: TilePhoto;
  size: number;
  onFinish: (completed: boolean) => void;
}

export function ScreensaverTile({ photo, incoming, size, onFinish }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const node = card.current;
    const image = back.current;
    if (!incoming || !node || !image) return;

    let active = true;
    let animation: Animation | undefined;
    const timeout = window.setTimeout(() => finish(false), 10000);

    function finish(completed: boolean) {
      if (!active) return;
      active = false;
      window.clearTimeout(timeout);
      onFinish(completed);
    }

    // Keep the old face visible until the actual responsive image is ready.
    image.decode().then(
      () => {
        if (!active) return;
        window.clearTimeout(timeout);
        if (
          !node.animate ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          finish(true);
          return;
        }

        animation = node.animate(
          [
            { transform: "rotateY(0deg) scale(1)" },
            { transform: "rotateY(90deg) scale(1.025)" },
            { transform: "rotateY(180deg) scale(1)" },
          ],
          {
            duration: 1200,
            easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
            fill: "forwards",
          },
        );
        animation.finished.then(
          () => finish(true),
          () => finish(false),
        );
      },
      () => finish(false),
    );

    return () => {
      active = false;
      window.clearTimeout(timeout);
      animation?.cancel();
    };
  }, [incoming, onFinish]);

  return (
    <div
      className="relative"
      style={incoming ? { perspective: size * 3.5, zIndex: 1 } : undefined}
    >
      <div
        ref={card}
        className="absolute inset-0"
        style={incoming ? { transformStyle: "preserve-3d" } : undefined}
      >
        {/* Keep the decoded image mounted when the back becomes the front. */}
        {(incoming ? [photo, incoming] : [photo]).map((face, index) => (
          <div
            key={face.id}
            className="absolute inset-0"
            aria-hidden={index === 1}
            style={{
              backfaceVisibility: "hidden",
              transform: index === 1 ? "rotateY(180deg)" : undefined,
            }}
          >
            <BlurImage
              imageRef={index === 1 ? back : undefined}
              src={keyToUrl(face.url)}
              alt={face.title}
              blurhash={face.blurData}
              fill
              sizes={`${Math.ceil(size)}px`}
              loading={index === 1 ? "eager" : "lazy"}
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
