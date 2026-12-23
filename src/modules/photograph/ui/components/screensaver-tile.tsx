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
  single?: boolean;
  onFinish: (completed: boolean) => void;
}

const flipTiming: KeyframeAnimationOptions = {
  duration: 1200,
  easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
  fill: "forwards",
};

// The shared easing maps these offsets to angles, not elapsed milliseconds.
const lightFrames = [
  { offset: 0, opacity: 0 },
  { offset: 0.125, opacity: 0.09 },
  { offset: 0.25, opacity: 0.32 },
  { offset: 0.375, opacity: 0.65 },
  { offset: 0.5, opacity: 1 },
  { offset: 0.625, opacity: 0.65 },
  { offset: 0.75, opacity: 0.32 },
  { offset: 0.875, opacity: 0.09 },
  { offset: 1, opacity: 0 },
];

export function ScreensaverTile({
  photo,
  incoming,
  size,
  single,
  onFinish,
}: Props) {
  const card = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const node = card.current;
    const image = back.current;
    if (!incoming || !node || !image) return;

    let active = true;
    const animations: Animation[] = [];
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

        const rotation = node.animate(
          [
            { transform: "rotateY(0deg) scale(1)" },
            { transform: "rotateY(90deg) scale(1.025)" },
            { transform: "rotateY(180deg) scale(1)" },
          ],
          flipTiming,
        );
        animations.push(rotation);
        // Opacity on the card itself would flatten its preserve-3d children.
        for (const light of node.querySelectorAll("[data-tile-light]")) {
          animations.push(light.animate(lightFrames, flipTiming));
        }
        rotation.finished.then(
          () => finish(true),
          () => finish(false),
        );
      },
      () => finish(false),
    );

    return () => {
      active = false;
      window.clearTimeout(timeout);
      for (const animation of animations) animation.cancel();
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
              sizes={single ? "100vw" : `${Math.ceil(size)}px`}
              loading={index === 1 ? "eager" : "lazy"}
              className={single ? "object-contain" : "object-cover"}
            />
            {incoming && (
              <div
                data-tile-light
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0"
                style={{
                  background: `linear-gradient(to ${index === 0 ? "right" : "left"},
                    rgb(0 0 0 / 43%), rgb(0 0 0 / 65%) 55%, rgb(0 0 0 / 78%))`,
                  boxShadow: `inset ${index === 0 ? 1 : -1}px 0 rgb(255 255 255 / 45%),
                    0 ${size * 0.015}px ${size * 0.09}px rgb(0 0 0 / 85%)`,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
