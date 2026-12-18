import { useSyncExternalStore } from "react";

export const gridLayouts = {
  Compact: "grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6",
  Comfortable:
    "grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
  Large: "grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3",
};

export type PhotoLayout = keyof typeof gridLayouts | "List";
const key = "dashboard:photo-layout";
const defaultLayout = "Comfortable";
let fallback: PhotoLayout = defaultLayout;

function read(): PhotoLayout {
  try {
    const value = localStorage.getItem(key);
    if (value === "List" || (value && Object.hasOwn(gridLayouts, value)))
      return value as PhotoLayout;
  } catch {
    // Private browsing can disallow local storage.
  }
  return fallback;
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(key, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(key, listener);
  };
}

export function usePhotoLayout() {
  const layout = useSyncExternalStore<PhotoLayout>(
    subscribe,
    read,
    () => defaultLayout,
  );
  function setLayout(value: PhotoLayout) {
    fallback = value;
    try {
      localStorage.setItem(key, value);
    } catch {
      // The in-memory preference still works for this visit.
    }
    window.dispatchEvent(new Event(key));
  }
  return { layout, setLayout };
}
