"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Settings,
  Shuffle,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTRPC } from "@/trpc/client";
import {
  readSettings,
  saveSettings,
  type ScreensaverSettings,
} from "../../lib/screensaver-settings";
import { PhotoLightbox } from "../components/photo-lightbox";
import { ScreensaverSettingsModal } from "../components/screensaver-settings-modal";
import type { TilePhoto } from "../components/screensaver-tile";
import { ScreensaverWall } from "../components/screensaver-wall";

function subscribeVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

const control =
  "grid size-11 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-2 disabled:opacity-35 [&_svg]:size-5";

export const ScreensaverView = () => {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery({
    ...trpc.discover.getScreensaverPhotos.queryOptions(),
    refetchOnWindowFocus: false,
  });
  const visible = useSyncExternalStore<boolean | null>(
    subscribeVisibility,
    () => !document.hidden,
    () => null,
  );
  if (visible === null) return <div className="fixed inset-0 bg-black" />;
  return <Player data={data} visible={visible} />;
};

function Player({ data, visible }: { data: TilePhoto[]; visible: boolean }) {
  const [settings, setSettings] = useState(readSettings);
  const [paused, setPaused] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState<TilePhoto | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [round, setRound] = useState(0);
  const [controls, setControls] = useState(false);
  const [mouse, setMouse] = useState(false);
  const timer = useRef(0);
  const toolbar = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(
    () => !!document.fullscreenElement,
  );
  const [canFullscreen, setCanFullscreen] = useState(
    () => !!document.fullscreenEnabled,
  );
  const photos = useMemo(
    () => (settings.favorites ? data.filter((p) => p.isFavorite) : data),
    [data, settings.favorites],
  );
  const canFlip = useMemo(
    () => new Set(photos.map((p) => p.url)).size > 1,
    [photos],
  );
  const overlay = editing || !!preview;
  const pinned = useRef(false);
  const lastActivity = useRef(0);

  const reveal = useCallback(() => {
    setControls(true);
    lastActivity.current = performance.now();
    if (timer.current) return;
    function hideWhenIdle() {
      const remaining = 2500 - (performance.now() - lastActivity.current);
      if (remaining > 0) {
        timer.current = window.setTimeout(hideWhenIdle, remaining);
        return;
      }
      timer.current = 0;
      if (!pinned.current && !toolbar.current?.querySelector(":focus-visible"))
        setControls(false);
    }
    timer.current = window.setTimeout(hideWhenIdle, 2500);
  }, []);

  const openPhoto = useCallback(
    (photo: TilePhoto, target: HTMLButtonElement, touch: boolean) => {
      const firstTap = touch && toolbar.current?.dataset.visible !== "true";
      reveal();
      if (firstTap) return;
      trigger.current = target;
      setPreview(photo);
    },
    [reveal],
  );

  async function toggleFullscreen() {
    if (!canFullscreen) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setCanFullscreen(false);
    }
  }

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      overlay ||
      event.defaultPrevented ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    switch (event.key.toLowerCase()) {
      case " ":
        if (
          event.target instanceof HTMLButtonElement &&
          event.target.matches(":focus-visible")
        )
          return;
        if (canFlip) setPaused((value) => !value);
        break;
      case "r":
        if (canFlip) setRound((value) => value + 1);
        break;
      case "s":
        setEditing(true);
        break;
      case "f":
        void toggleFullscreen();
        break;
      default:
        return;
    }
    event.preventDefault();
    reveal();
  });

  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement);
    const key = (event: KeyboardEvent) => shortcut(event);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(timer.current);
      timer.current = 0;
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", key);
    };
  }, []);

  function apply(next: ScreensaverSettings) {
    if (next.avoidDuplicates !== settings.avoidDuplicates)
      setRound((r) => r + 1);
    setSettings(next);
    saveSettings(next);
    setEditing(false);
    reveal();
  }

  return (
    <div
      className={`group/wall fixed inset-0 h-dvh overflow-hidden bg-black text-white select-none ${controls || overlay ? "" : "cursor-none"}`}
      data-hover={controls && mouse && settings.hover && !overlay}
      onPointerMove={(event) => {
        if (overlay || event.pointerType !== "mouse") return;
        if (!mouse) setMouse(true);
        reveal();
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "touch") setMouse(false);
      }}
    >
      <div
        ref={toolbar}
        role="group"
        aria-label="Screensaver controls"
        data-visible={controls}
        onFocus={reveal}
        onBlur={reveal}
        onClick={reveal}
        onPointerEnter={(event) => {
          pinned.current = event.pointerType === "mouse";
        }}
        onPointerLeave={() => {
          pinned.current = false;
          reveal();
        }}
        className={`absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full border border-white/15 bg-neutral-900/70 p-1 shadow-2xl backdrop-blur-xl backdrop-saturate-150 transition-opacity duration-200 motion-reduce:transition-none ${controls ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <button
          className={control}
          disabled={!canFlip}
          title={paused ? "Play (Space)" : "Pause (Space)"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          className={control}
          disabled={!canFlip}
          title="Shuffle (R)"
          onClick={() => setRound(round + 1)}
        >
          <Shuffle />
        </button>
        <span className="mx-1 h-5 w-px bg-white/20" />
        <button
          className={control}
          title="Settings (S)"
          onClick={() => setEditing(true)}
        >
          <Settings />
        </button>
        {canFullscreen && (
          <button
            className={control}
            title={fullscreen ? "Exit fullscreen (F)" : "Enter fullscreen (F)"}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      {photos.length ? (
        <ScreensaverWall
          key={round}
          photos={photos}
          playing={visible && !paused && !overlay}
          settings={settings}
          onPreview={openPhoto}
        />
      ) : (
        <div
          className="grid h-full place-content-center gap-4 text-center text-sm text-white/65"
          onPointerDown={reveal}
        >
          {data.length
            ? "No favorites in this collection"
            : "No public photos yet"}
          {data.length > 0 && (
            <button
              className="rounded-full bg-white/15 px-4 py-2 text-white"
              onClick={() => apply({ ...settings, favorites: false })}
            >
              Show all photos
            </button>
          )}
        </div>
      )}
      {editing && (
        <ScreensaverSettingsModal
          settings={settings}
          photos={data}
          onClose={() => {
            setEditing(false);
            reveal();
          }}
          onApply={apply}
        />
      )}
      {preview && (
        <PhotoLightbox
          trigger={trigger}
          photo={preview}
          onClose={() => {
            setPreview(null);
            reveal();
          }}
        />
      )}
    </div>
  );
}
