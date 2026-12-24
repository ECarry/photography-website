import { z } from "zod";

export const durations = { Slow: 1600, Normal: 1200, Fast: 800 };
const schema = z.object({
  rows: z.number().int().min(2).max(8).nullable(),
  interval: z.number().int().min(1500).max(10000),
  speed: z.enum(["Slow", "Normal", "Fast"]),
  favorites: z.boolean(),
  avoidDuplicates: z.boolean(),
  hover: z.boolean(),
});
export type ScreensaverSettings = z.infer<typeof schema>;
export const defaults: ScreensaverSettings = {
  rows: null,
  interval: 2400,
  speed: "Normal",
  favorites: false,
  avoidDuplicates: true,
  hover: true,
};

const key = "screensaver:v1";

export function readSettings() {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: ScreensaverSettings) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    // Settings still apply to this session when storage is unavailable.
  }
}
