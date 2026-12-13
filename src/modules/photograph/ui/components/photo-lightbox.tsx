"use client";

import Image from "next/image";
import { Maximize, Minimize, Minus, Plus, X } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { keyToUrl } from "@/modules/s3/lib/key-to-url";
import { usePhotoZoom } from "./use-photo-zoom";

interface Props {
  trigger: RefObject<HTMLButtonElement | null>;
  photo: { url: string; title: string | null; width: number; height: number };
  onClose: () => void;
}

const button =
  "grid size-11 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 [&_svg]:size-5";

export function PhotoLightbox({ trigger, photo, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const enteredFullscreen = useRef(false);
  const timer = useRef<number>(0);
  const [visible, setVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(
    () => !!document.fullscreenElement,
  );
  const [canFullscreen, setCanFullscreen] = useState(
    () => !!document.fullscreenEnabled,
  );
  const ratio = (photo.width || 1) / (photo.height || 1);

  function reveal() {
    setVisible(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), 2500);
  }

  function toggleControls() {
    if (visible) setVisible(false);
    else reveal();
  }

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      if (enteredFullscreen.current && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  function transition(reverse: boolean) {
    const frame = trigger.current?.getBoundingClientRect();
    const target = image.current;
    if (
      !target ||
      !frame ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timing: KeyframeAnimationOptions = {
      duration: reverse ? 300 : 380,
      easing: "cubic-bezier(0.22,1,0.36,1)",
    };
    const small = {
      left: `${frame.left}px`,
      top: `${frame.top}px`,
      width: `${frame.width}px`,
      height: `${frame.height}px`,
      transform: "translate(0,0) scale(1)",
    };
    const large = {
      left: `${target.offsetLeft}px`,
      top: `${target.offsetTop}px`,
      width: target.style.width,
      height: target.style.height,
      transform: target.style.transform,
    };
    dialog.current!.animate(
      {
        backgroundColor: reverse
          ? ["#0a0a0a", "transparent"]
          : ["transparent", "#0a0a0a"],
      },
      timing,
    );
    return target.animate(reverse ? [large, small] : [small, large], timing);
  }

  function close() {
    if (closing.current) return;
    closing.current = true;
    const animation = transition(true);
    if (animation) animation.finished.then(onClose, onClose);
    else onClose();
  }

  const { stage, view, naturalScale, handlers, zoom, reset } = usePhotoZoom(
    image,
    photo.width || 1,
    photo.height || 1,
    close,
    toggleControls,
  );

  const animateOpen = useEffectEvent(() => transition(false));
  useLayoutEffect(() => {
    const preview =
      trigger.current?.parentElement?.querySelector("img")?.currentSrc;
    if (preview) image.current!.style.backgroundImage = `url("${preview}")`;
    const animation = animateOpen();
    return () => animation?.cancel();
  }, [trigger]);

  useEffect(() => {
    const sync = () => {
      setFullscreen(!!document.fullscreenElement);
      if (!document.fullscreenElement) enteredFullscreen.current = false;
    };
    document.addEventListener("fullscreenchange", sync);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), 2500);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);

  async function toggleFullscreen() {
    if (!canFullscreen) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        enteredFullscreen.current = true;
      }
    } catch {
      setCanFullscreen(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label={photo.title || "Photo viewer"}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none touch-none overflow-hidden bg-[#0a0a0a] p-0 text-white select-none backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse") reveal();
      }}
      onWheel={reveal}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        reveal();
        switch (event.key.toLowerCase()) {
          case "f":
            void toggleFullscreen();
            break;
          case "+":
          case "=":
            zoom(1.5);
            break;
          case "-":
            zoom(1 / 1.5);
            break;
          case "0":
            reset();
            break;
          default:
            return;
        }
        event.preventDefault();
      }}
    >
      <div
        ref={stage}
        className={`absolute inset-0 grid place-items-center ${view.scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
        {...handlers}
      >
        <div
          ref={image}
          className="pointer-events-none absolute bg-cover bg-center"
          style={{
            width: `min(100vw, ${ratio * 100}dvh)`,
            height: `min(100dvh, ${100 / ratio}vw)`,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        >
          <Image
            src={keyToUrl(photo.url)}
            alt={photo.title || "Photograph"}
            fill
            unoptimized
            loading="eager"
            className="object-cover"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        </div>
      </div>
      <div
        className={`transition-opacity duration-200 motion-reduce:transition-none ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onFocus={reveal}
      >
        <button
          type="button"
          aria-label="Close photo"
          onClick={close}
          className={`${button} absolute top-[max(1rem,env(safe-area-inset-top))] right-4 bg-black/55 backdrop-blur-md`}
        >
          <X />
        </button>
        <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center rounded-full border border-white/15 bg-black/60 p-1 backdrop-blur-md">
          <button
            type="button"
            aria-label="Zoom out"
            className={button}
            disabled={view.scale <= 1}
            onClick={() => zoom(1 / 1.5)}
          >
            <Minus />
          </button>
          <button
            type="button"
            aria-label="Fit to screen"
            title="Fit to screen (0)"
            className="h-11 w-16 text-sm tabular-nums"
            onClick={reset}
          >
            {Math.round((view.scale / naturalScale) * 100)}%
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            className={button}
            disabled={view.scale >= Math.max(4, naturalScale)}
            onClick={() => zoom(1.5)}
          >
            <Plus />
          </button>
          {canFullscreen && (
            <>
              <span className="mx-1 h-5 w-px bg-white/20" />
              <button
                type="button"
                aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                className={button}
                onClick={toggleFullscreen}
              >
                {fullscreen ? <Minimize /> : <Maximize />}
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
