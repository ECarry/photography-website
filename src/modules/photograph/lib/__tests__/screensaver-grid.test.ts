import { describe, expect, it } from "vitest";
import { screensaverGrid } from "../screensaver-grid";

describe("screensaver grid", () => {
  it.each([
    [390, 844, 6],
    [844, 390, 3],
    [1024, 1366, 5],
    [1366, 768, 5],
    [1920, 1080, 5],
    [2560, 1440, 6],
    [3840, 2160, 7],
    [3440, 1440, 5],
  ])(
    "covers %i x %i with %i rows and no hidden columns",
    (width, height, rows) => {
      const grid = screensaverGrid(width, height, 500, null);
      expect(grid.rows).toBe(rows);
      expect(Number.isInteger(grid.size)).toBe(true);
      expect(grid.size * grid.rows).toBeGreaterThanOrEqual(height);
      expect(grid.size * grid.rows - height).toBeLessThan(rows);
      expect(grid.size * grid.columns).toBeGreaterThanOrEqual(width);
      expect(grid.size * (grid.columns - 1)).toBeLessThan(width);
    },
  );

  it("leaves room for a spare photo in auto mode but honors a manual override", () => {
    expect(screensaverGrid(1920, 1080, 45, null).rows).toBe(4);
    expect(screensaverGrid(1920, 1080, 46, null).rows).toBe(5);
    expect(screensaverGrid(1920, 1080, 9, null).rows).toBe(2);
    expect(screensaverGrid(1920, 1080, 9, 7)).toMatchObject({
      rows: 7,
      autoRows: 2,
    });
  });

  it("uses a single full-screen image for tiny collections", () => {
    expect(screensaverGrid(390, 844, 2, 5)).toMatchObject({
      rows: 1,
      columns: 1,
    });
  });
});
