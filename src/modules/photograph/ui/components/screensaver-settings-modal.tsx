import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  defaults,
  durations,
  type ScreensaverSettings,
} from "../../lib/screensaver-settings";
import { screensaverGrid } from "../../lib/screensaver-grid";
import type { TilePhoto } from "./screensaver-tile";

interface Props {
  settings: ScreensaverSettings;
  photos: TilePhoto[];
  onClose: () => void;
  onApply: (settings: ScreensaverSettings) => void;
}

const button =
  "rounded-lg bg-white/10 px-3 py-1.5 font-medium hover:bg-white/15";
const select = "rounded-lg bg-white/10 px-2 py-1.5 text-right";

export function ScreensaverSettingsModal({
  settings,
  photos,
  onClose,
  onApply,
}: Props) {
  const [draft, setDraft] = useState(settings);
  const count = useMemo(
    () =>
      new Set(
        photos
          .filter((p) => !draft.favorites || p.isFavorite)
          .map((p) => p.url),
      ).size,
    [photos, draft.favorites],
  );
  const { rows, columns, autoRows } = screensaverGrid(
    window.innerWidth,
    window.innerHeight,
    count,
    draft.rows,
  );
  const update = (patch: Partial<ScreensaverSettings>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const minInterval = durations[draft.speed] + 300;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[90dvh] gap-5 overflow-y-auto rounded-2xl border-white/15 bg-neutral-900/85 p-5 text-sm text-white shadow-2xl backdrop-blur-2xl [color-scheme:dark] sm:max-w-[420px]"
      >
        <DialogHeader>
          <DialogTitle className="text-base">Screensaver Settings</DialogTitle>
          <DialogDescription className="text-xs text-white/60">
            {count} {count === 1 ? "photo" : "photos"}
            {count > 2 && ` / ${columns} columns x ${rows} rows`}
          </DialogDescription>
        </DialogHeader>
        {count > 2 && (
          <div>
            <div
              aria-hidden="true"
              className="mb-3 flex h-20 justify-center overflow-hidden rounded-xl bg-black/25 py-2"
            >
              <svg
                viewBox={`0 0 ${columns * 10} ${rows * 10}`}
                className="h-full max-w-full"
              >
                <defs>
                  <pattern
                    id="screensaver-grid-preview"
                    width="10"
                    height="10"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect
                      width="9"
                      height="9"
                      rx="1"
                      fill="white"
                      opacity=".28"
                    />
                  </pattern>
                </defs>
                <rect
                  width="100%"
                  height="100%"
                  fill="url(#screensaver-grid-preview)"
                />
                <rect
                  x={Math.floor(columns / 2) * 10}
                  y={Math.floor(rows / 2) * 10}
                  width="9"
                  height="9"
                  rx="1"
                  fill="#509cff"
                />
              </svg>
            </div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="screensaver-rows">
                Rows{" "}
                <span className="ml-2 tabular-nums text-white/60">{rows}</span>
              </label>
              <button
                aria-pressed={draft.rows === null}
                className="rounded-md bg-white/10 px-2 py-1 text-xs aria-pressed:bg-blue-600"
                onClick={() =>
                  update({ rows: draft.rows === null ? autoRows : null })
                }
              >
                Auto
              </button>
            </div>
            <input
              id="screensaver-rows"
              type="range"
              className="w-full accent-blue-500"
              min={2}
              max={8}
              value={rows}
              onChange={(event) => update({ rows: Number(event.target.value) })}
            />
          </div>
        )}
        <label className="grid gap-2">
          <span className="flex justify-between">
            Flip interval{" "}
            <span className="tabular-nums text-white/70">
              {(draft.interval / 1000).toFixed(1)}s
            </span>
          </span>
          <input
            type="range"
            min={Math.max(1500, minInterval)}
            max={10000}
            step={100}
            value={draft.interval}
            className="w-full accent-blue-500"
            onChange={(event) =>
              update({ interval: Number(event.target.value) })
            }
          />
        </label>
        <div className="grid gap-3 rounded-xl bg-white/5 p-3">
          <label className="flex items-center justify-between">
            Animation speed
            <select
              className={select}
              value={draft.speed}
              onChange={(event) => {
                const speed = event.target
                  .value as ScreensaverSettings["speed"];
                update({
                  speed,
                  interval: Math.max(draft.interval, durations[speed] + 300),
                });
              }}
            >
              {Object.keys(durations).map((speed) => (
                <option key={speed}>{speed}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between">
            Photo source
            <select
              className={select}
              value={draft.favorites ? "favorites" : "all"}
              onChange={(event) =>
                update({ favorites: event.target.value === "favorites" })
              }
            >
              <option value="all">All photos</option>
              <option value="favorites">Favorites</option>
            </select>
          </label>
          {(["avoidDuplicates", "hover"] as const).map((key) => (
            <label key={key} className="flex items-center justify-between py-1">
              {key === "hover" ? "Hover preview" : "Avoid duplicates"}
              <input
                type="checkbox"
                role="switch"
                checked={draft[key]}
                onChange={(event) => update({ [key]: event.target.checked })}
                className="h-5 w-9 appearance-none rounded-full bg-white/25 p-0.5 before:block before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-blue-500 checked:before:translate-x-4 motion-reduce:before:transition-none"
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-4">
          <button
            className="mr-auto py-1.5 text-xs text-white/70 hover:text-white"
            onClick={() => setDraft(defaults)}
          >
            Restore defaults
          </button>
          <button className={button} onClick={onClose}>
            Cancel
          </button>
          <button
            className="rounded-lg bg-blue-600 px-4 py-1.5 font-medium hover:bg-blue-500"
            onClick={() => onApply(draft)}
          >
            Done
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
