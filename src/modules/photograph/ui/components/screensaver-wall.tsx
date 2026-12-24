import { getImageProps } from "next/image";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";
import {
  createDeck,
  finishFlip,
  nextFlip,
  resizeDeck,
  type PhotoDeck,
  type PhotoFlip,
} from "../../lib/screensaver-deck";
import { screensaverGrid } from "../../lib/screensaver-grid";
import {
  durations,
  type ScreensaverSettings,
} from "../../lib/screensaver-settings";
import { ScreensaverTile, type TilePhoto } from "./screensaver-tile";

interface Props {
  photos: TilePhoto[];
  settings: ScreensaverSettings;
  playing: boolean;
  onPreview: (
    photo: TilePhoto,
    target: HTMLButtonElement,
    touch: boolean,
  ) => void;
}

interface Wall {
  source: TilePhoto[];
  grid: ReturnType<typeof screensaverGrid>;
  deck: PhotoDeck<TilePhoto>;
  flip: PhotoFlip<TilePhoto> | null;
  elapsed: number;
}

function preload(deck: PhotoDeck<TilePhoto>, sizes: string) {
  const visible = new Set(deck.cells);
  const images: HTMLImageElement[] = [];
  for (const photo of deck.order) {
    if (visible.has(photo)) continue;
    const { props } = getImageProps({
      src: keyToUrl(photo.url),
      alt: "",
      fill: true,
      sizes,
    });
    const image = new Image();
    image.fetchPriority = "low";
    image.sizes = sizes;
    if (props.srcSet) image.srcset = props.srcSet;
    image.src = props.src;
    void image.decode().catch(() => {});
    images.push(image);
    if (images.length === 2) break;
  }
  return () => {
    for (const image of images) {
      image.removeAttribute("srcset");
      image.removeAttribute("src");
    }
  };
}

export const ScreensaverWall = memo(function ScreensaverWall({
  photos,
  settings,
  playing,
  onPreview,
}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [wall, setWall] = useState<Wall | null>(null);
  const { rows, speed, interval, avoidDuplicates } = settings;
  const duration = durations[speed];
  if (!playing && wall?.flip) {
    setWall({ ...wall, flip: null, elapsed: 0 });
  }

  useEffect(() => {
    const element = viewport.current!;
    const count = new Set(photos.map((p) => p.url)).size;
    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const grid = screensaverGrid(width, height, count, rows);
      setWall((current) => {
        const previous = current?.source === photos ? current.deck : null;
        const deck = previous
          ? resizeDeck(previous, grid.columns, grid.rows)
          : createDeck(photos, grid.columns, grid.rows);
        if (current && previous === deck) return { ...current, grid };
        return { source: photos, grid, deck, flip: null, elapsed: 0 };
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [photos, rows]);

  const deck = wall?.deck;
  const single = wall?.grid.rows === 1;
  const sizes = single ? "100vw" : `${wall?.grid.size}px`;
  useEffect(() => {
    if (
      playing &&
      avoidDuplicates &&
      deck &&
      deck.order.length > deck.cells.length
    ) {
      return preload(deck, sizes);
    }
  }, [playing, deck, sizes, avoidDuplicates]);

  const handleFinish = useCallback(
    (completed: boolean) => {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      setWall((current) => {
        if (!current?.flip) return current;
        return {
          ...current,
          deck: finishFlip(current.deck, current.flip, completed),
          flip: null,
          elapsed: completed && !reduced ? duration : 0,
        };
      });
    },
    [duration],
  );

  const flip = wall?.flip;
  const elapsed = wall?.elapsed ?? 0;
  useEffect(() => {
    if (!playing || !deck || deck.order.length < 2 || flip) return;
    let timer: number;
    function tick() {
      if (!deck || document.hidden) return;
      const protectedTile = viewport.current?.querySelector<HTMLElement>(
        "[data-slot-index]:focus-visible, [data-hover=true] [data-slot-index]:hover",
      );
      const next = nextFlip(
        deck,
        Number(protectedTile?.dataset.slotIndex ?? -1),
        avoidDuplicates,
      );
      if (!next) {
        timer = window.setTimeout(tick, interval);
        return;
      }
      setWall((current) =>
        current?.deck === deck ? { ...current, flip: next } : current,
      );
    }
    // Never catch up missed ticks after a slow decode or a background tab.
    timer = window.setTimeout(tick, Math.max(300, interval - elapsed));
    return () => window.clearTimeout(timer);
  }, [deck, flip, playing, interval, elapsed, avoidDuplicates]);

  return (
    <div
      ref={viewport}
      className="absolute inset-0 flex items-center justify-center"
    >
      {wall && deck && (
        <div
          className="relative grid shrink-0"
          style={{
            gridTemplateColumns: single
              ? "100vw"
              : `repeat(${deck.columns}, ${wall.grid.size}px)`,
            gridTemplateRows: single
              ? "100dvh"
              : `repeat(${wall.grid.rows}, ${wall.grid.size}px)`,
          }}
        >
          {deck.cells.map((photo, index) => (
            <ScreensaverTile
              key={`${Math.floor(index / deck.columns)}:${index % deck.columns}`}
              slot={index}
              size={wall.grid.size}
              single={single}
              duration={duration}
              photo={photo}
              incoming={
                playing && flip?.index === index ? flip.photo : undefined
              }
              onPreview={onPreview}
              onFinish={handleFinish}
            />
          ))}
        </div>
      )}
    </div>
  );
});
