"use client";

import { useTRPC } from "@/trpc/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useEffect, useCallback, useEffectEvent } from "react";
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
  type PhotoDeck,
  type PhotoFlip,
} from "../../lib/screensaver-deck";

const FIXED_ROWS = 4;
const FLIP_INTERVAL = 2000;

export const ScreensaverView = () => {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.discover.getScreensaverPhotos.queryOptions(),
  );

  const [deck, setDeck] = useState<PhotoDeck<TilePhoto> | null>(null);
  const [flip, setFlip] = useState<PhotoFlip<TilePhoto> | null>(null);
  const [cellSize, setCellSize] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [rows, setRows] = useState(FIXED_ROWS);
  const [flipInterval, setFlipInterval] = useState(FLIP_INTERVAL);
  const [mouseTimeout, setMouseTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!data || data.length === 0 || typeof window === "undefined") return;

    const initializeGrid = () => {
      // Fixed rows, calculate cell size based on screen height
      const calculatedCellSize = window.innerHeight / rows;
      const cols = Math.max(
        1,
        Math.ceil(window.innerWidth / calculatedCellSize),
      );
      const next = createDeck(data, cols, rows);
      setCellSize(
        next.cells.length === 1
          ? Math.max(window.innerWidth, window.innerHeight)
          : calculatedCellSize,
      );
      setFlip(null);
      setDeck(next);
    };

    initializeGrid();

    // Re-initialize on window resize
    const handleResize = () => {
      initializeGrid();
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [data, rows]);

  const flipRandomCell = useEffectEvent(() => {
    if (flip || document.hidden || !deck) return;
    setFlip(nextFlip(deck));
  });

  const handleFinish = useCallback(
    (completed: boolean) => {
      if (flip)
        setDeck((current) => current && finishFlip(current, flip, completed));
      setFlip(null);
    },
    [flip],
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

  const handleApply = (newRows: number, newFlipInterval: number) => {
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
  if (!deck) return null;
  const single = deck.cells.length === 1;

  return (
    <div className="fixed inset-0 bg-black overflow-hidden flex items-center justify-center">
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

      <ScreensaverSettingsModal
        isOpen={showModal}
        rows={rows}
        flipInterval={flipInterval}
        onClose={() => setShowModal(false)}
        onApply={handleApply}
      />

      <div
        className="relative"
        style={{
          display: "grid",
          gridTemplateColumns: single
            ? "100vw"
            : `repeat(${deck.columns}, ${cellSize}px)`,
          gridTemplateRows: single
            ? "100dvh"
            : `repeat(${rows}, ${cellSize}px)`,
        }}
      >
        {deck.cells.map((photo, index) => (
          <ScreensaverTile
            key={index}
            size={cellSize}
            single={single}
            photo={photo}
            incoming={flip?.index === index ? flip.photo : undefined}
            onFinish={handleFinish}
          />
        ))}
      </div>
    </div>
  );
};
