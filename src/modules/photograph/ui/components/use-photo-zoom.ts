import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";

type Point = { x: number; y: number };
const fit = { x: 0, y: 0, scale: 1 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const center = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

export function usePhotoZoom(
  image: RefObject<HTMLDivElement | null>,
  width: number,
  height: number,
  close: () => void,
  toggleControls: () => void,
) {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(fit);
  const current = useRef(fit);
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Point | null>(null);
  const lastTap = useRef<{ point: Point; time: number } | null>(null);
  const tapTimer = useRef<number>(0);
  const [naturalScale, setNaturalScale] = useState(1);

  function reset() {
    current.current = fit;
    setView(fit);
  }

  // Coordinates are relative to the viewport center, the transform origin.
  function move(scale: number, from: Point, to = from) {
    const surface = stage.current!;
    const photo = image.current!;
    const prev = current.current;
    scale = Math.max(1, Math.min(Math.max(4, naturalScale), scale));
    const axis = (key: "x" | "y", size: number, viewport: number) => {
      const bound = Math.max(0, (size * scale - viewport) / 2);
      const offset = to[key] - ((from[key] - prev[key]) * scale) / prev.scale;
      return Math.min(bound, Math.max(-bound, offset));
    };
    current.current = {
      scale,
      x: axis("x", photo.offsetWidth, surface.clientWidth),
      y: axis("y", photo.offsetHeight, surface.clientHeight),
    };
    setView(current.current);
  }

  function zoom(factor: number, point = { x: 0, y: 0 }) {
    move(current.current.scale * factor, point);
  }

  function point(event: { clientX: number; clientY: number }) {
    const rect = stage.current!.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    };
  }

  useLayoutEffect(() => {
    const surface = stage.current!;
    function resize() {
      const ratio = Math.min(
        surface.clientWidth / width,
        surface.clientHeight / height,
      );
      if (!ratio) return;
      setNaturalScale(1 / ratio);
      reset();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    return () => {
      observer.disconnect();
      window.clearTimeout(tapTimer.current);
    };
  }, [width, height]);

  function wheel(event: WheelEvent) {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 16);
    zoom(Math.exp(-delta * 0.002), point(event));
  }

  useLayoutEffect(() => {
    const surface = stage.current!;
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => surface.removeEventListener("wheel", wheel);
  });

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const active = pointers.current;
      active.set(event.pointerId, point(event));
      start.current = active.size === 1 ? point(event) : null;
      if (active.size > 1) {
        window.clearTimeout(tapTimer.current);
        lastTap.current = null;
      }
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const active = pointers.current;
      const prev = active.get(event.pointerId);
      if (!prev) return;
      const next = point(event);
      active.set(event.pointerId, next);
      if (active.size === 2) {
        const other = [...active.values()].find((p) => p !== next)!;
        const factor =
          distance(next, other) / Math.max(1, distance(prev, other));
        move(
          current.current.scale * factor,
          center(prev, other),
          center(next, other),
        );
      } else if (active.size === 1 && current.current.scale > 1) {
        move(current.current.scale, prev, next);
      }
    },
    onPointerCancel(event: PointerEvent<HTMLDivElement>) {
      pointers.current.delete(event.pointerId);
      start.current = null;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      if (!pointers.current.delete(event.pointerId) || !start.current) return;
      const origin = start.current;
      const end = point(event);
      const touch = event.pointerType !== "mouse";
      const dy = end.y - origin.y;
      if (
        touch &&
        current.current.scale === 1 &&
        dy > 90 &&
        dy > Math.abs(end.x - origin.x)
      ) {
        close();
        return;
      }
      if (distance(origin, end) > 8) return;
      const rect = image.current!.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        close();
        return;
      }
      const last = lastTap.current;
      window.clearTimeout(tapTimer.current);
      if (
        last &&
        event.timeStamp - last.time < 300 &&
        distance(last.point, end) < 30
      ) {
        lastTap.current = null;
        if (current.current.scale > 1) reset();
        else zoom(naturalScale > 1 ? naturalScale : 2, end);
      } else {
        lastTap.current = { point: end, time: event.timeStamp };
        if (touch) tapTimer.current = window.setTimeout(toggleControls, 300);
      }
    },
  };

  return { stage, view, naturalScale, handlers, zoom, reset };
}
