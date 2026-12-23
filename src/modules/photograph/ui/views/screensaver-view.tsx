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

interface Flip {
  index: number;
  photo: TilePhoto;
}

const FIXED_ROWS = 4;
const FLIP_INTERVAL = 2000;

export const ScreensaverView = () => {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.discover.getScreensaverPhotos.queryOptions(),
  );

  const [gridCells, setGridCells] = useState<TilePhoto[]>([]);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [gridSize, setGridSize] = useState({ cols: 0, rows: 0 });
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
      setCellSize(calculatedCellSize);

      // Calculate cols - allow extra columns for horizontal overflow
      const cols = Math.ceil(window.innerWidth / calculatedCellSize) + 2;
      const totalCells = cols * rows;

      const cells = Array.from(
        { length: totalCells },
        () => data[Math.floor(Math.random() * data.length)],
      );

      setFlip(null);
      setGridCells(cells);
      setGridSize({ cols, rows });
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
    if (flip || document.hidden || !gridCells.length || data.length < 2) return;
    // Exclude the two overflow columns outside the centered wall.
    const row = Math.floor(Math.random() * gridSize.rows);
    const col = 1 + Math.floor(Math.random() * (gridSize.cols - 2));
    const index = row * gridSize.cols + col;
    const candidates = data.filter((photo) => photo.id !== gridCells[index].id);
    if (candidates.length) {
      setFlip({
        index,
        photo: candidates[Math.floor(Math.random() * candidates.length)],
      });
    }
  });

  const finishFlip = useCallback(
    (completed: boolean) => {
      if (completed && flip) {
        setGridCells((cells) =>
          cells.map((photo, index) =>
            index === flip.index ? flip.photo : photo,
          ),
        );
      }
      setFlip(null);
    },
    [flip],
  );

  useEffect(() => {
    if (gridCells.length === 0 || data.length < 2) return;
    const interval = window.setInterval(
      () => flipRandomCell(),
      Math.max(500, flipInterval),
    );
    return () => window.clearInterval(interval);
  }, [data.length, gridCells.length, flipInterval]);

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

  if (!data.length || gridCells.length === 0) return null;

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
          gridTemplateColumns: `repeat(${gridSize.cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${gridSize.rows}, ${cellSize}px)`,
          height: "100vh",
        }}
      >
        {gridCells.map((photo, index) => (
          <ScreensaverTile
            key={index}
            size={cellSize}
            photo={photo}
            incoming={flip?.index === index ? flip.photo : undefined}
            onFinish={finishFlip}
          />
        ))}
      </div>
    </div>
  );
};
