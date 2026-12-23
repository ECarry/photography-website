"use client";

import { useTRPC } from "@/trpc/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  useState,
  useEffect,
  useCallback,
  useEffectEvent,
  useRef,
} from "react";
import {
  ScreensaverTile,
  type TilePhoto,
} from "../components/screensaver-tile";
import { ScreensaverSettingsModal } from "@/modules/photograph/ui/components/screensaver-settings-modal";
import { Button } from "@/components/ui/button";
import { Settings, Maximize, Minimize } from "lucide-react";
import {
  createDeck,
  finishFlip,
  nextFlip,
  resizeDeck,
  type PhotoDeck,
  type PhotoFlip,
} from "../../lib/screensaver-deck";
import { screensaverGrid } from "../../lib/screensaver-grid";

const FLIP_INTERVAL = 2000;

interface Wall {
  source: TilePhoto[];
  deck: PhotoDeck<TilePhoto>;
  grid: ReturnType<typeof screensaverGrid>;
}

export const ScreensaverView = () => {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.discover.getScreensaverPhotos.queryOptions(),
  );

  const viewport = useRef<HTMLDivElement>(null);
  const [wall, setWall] = useState<Wall | null>(null);
  const deck = wall?.deck;
  const [flip, setFlip] = useState<PhotoFlip<TilePhoto> | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [rows, setRows] = useState<number | null>(null);
  const [flipInterval, setFlipInterval] = useState(FLIP_INTERVAL);
  const [mouseTimeout, setMouseTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fitWall = useEffectEvent((width: number, height: number) => {
    if (!width || !height || !data.length) return;
    const previous = wall?.source === data ? wall.deck : null;
    const count =
      previous?.order.length ?? new Set(data.map((photo) => photo.url)).size;
    const grid = screensaverGrid(width, height, count, rows);
    const next = previous
      ? resizeDeck(previous, grid.columns, grid.rows)
      : createDeck(data, grid.columns, grid.rows);
    if (next !== previous) setFlip(null);
    setWall((current) =>
      next === previous && current
        ? { ...current, grid }
        : { source: data, grid, deck: next },
    );
  });

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      fitWall(element.clientWidth, element.clientHeight);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [data, rows]);

  const flipRandomCell = useEffectEvent(() => {
    if (flip || document.hidden || !deck) return;
    setFlip(nextFlip(deck));
  });

  const handleFinish = useCallback(
    (completed: boolean) => {
      if (flip) {
        setWall((current) => {
          if (!current || current.deck !== deck) return current;
          return {
            ...current,
            deck: finishFlip(current.deck, flip, completed),
          };
        });
      }
      setFlip(null);
    },
    [deck, flip],
  );

  const canFlip = data.length > 1 && !!deck && deck.order.length > 1;
  useEffect(() => {
    if (!canFlip) return;
    const interval = window.setInterval(
      () => flipRandomCell(),
      Math.max(500, flipInterval),
    );
    return () => window.clearInterval(interval);
  }, [canFlip, flipInterval]);

  useEffect(() => {
    const handleMouseMove = () => {
      setShowControls(true);

      if (mouseTimeout) {
        clearTimeout(mouseTimeout);
      }

      const timeout = setTimeout(() => {
        setShowControls(false);
      }, 3000);

      setMouseTimeout(timeout);
    };

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      if (mouseTimeout) {
        clearTimeout(mouseTimeout);
      }
    };
  }, [mouseTimeout]);

  const handleApply = (newRows: number | null, newFlipInterval: number) => {
    setRows(newRows);
    setFlipInterval(newFlipInterval);
    setShowModal(false);
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  if (!data.length) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-black text-sm text-white/60">
        No public photos yet
      </div>
    );
  }
  const single = wall?.grid.rows === 1;

  return (
    <div
      ref={viewport}
      className="fixed inset-0 flex h-dvh items-center justify-center overflow-hidden bg-black"
    >
      {showControls && (
        <div className="fixed top-8 right-8 z-50 flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? <Minimize /> : <Maximize />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowModal(true)}
            title="Settings"
          >
            <Settings />
          </Button>
        </div>
      )}

      {showModal && wall && (
        <ScreensaverSettingsModal
          rows={rows}
          autoRows={wall.grid.autoRows}
          flipInterval={flipInterval}
          onClose={() => setShowModal(false)}
          onApply={handleApply}
        />
      )}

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
              size={wall.grid.size}
              single={single}
              photo={photo}
              incoming={flip?.index === index ? flip.photo : undefined}
              onFinish={handleFinish}
            />
          ))}
        </div>
      )}
    </div>
  );
};
