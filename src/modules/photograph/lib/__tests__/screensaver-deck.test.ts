import { describe, expect, it } from "vitest";
import {
  createDeck,
  finishFlip,
  nextFlip,
  resizeDeck,
} from "../screensaver-deck";

function photos(count: number) {
  return Array.from({ length: count }, (_, i) => ({ url: `${i}.jpg` }));
}

describe("screensaver photo rotation", () => {
  it("shows every distinct image before reusing one, even with duplicate records", () => {
    const library = photos(40);
    let deck = createDeck([...library, { ...library[0] }], 5, 4);
    const seen = new Set(deck.cells.map((photo) => photo.url));
    expect(seen.size).toBe(20);
    for (let i = 0; i < 20; i++) {
      const flip = nextFlip(deck)!;
      expect(seen.has(flip.photo.url)).toBe(false);
      seen.add(flip.photo.url);
      deck = finishFlip(deck, flip, true);
    }
    expect(seen.size).toBe(library.length);
  });

  it("rotates every tile without duplicates with just one spare image", () => {
    let deck = createDeck(photos(13), 4, 3);
    for (let round = 0; round < 5; round++) {
      const positions = new Set<number>();
      for (let i = 0; i < 12; i++) {
        const flip = nextFlip(deck)!;
        positions.add(flip.index);
        deck = finishFlip(deck, flip, true);
        expect(new Set(deck.cells).size).toBe(12);
      }
      expect(positions.size).toBe(12);
    }
  });

  it.each([3, 5, 12, 31, 32])(
    "keeps adjacent tiles distinct with %i images",
    (count) => {
      let deck = createDeck(photos(count), 8, 4);
      for (let step = 0; step < 40; step++) {
        const { cells, columns } = deck;
        expect(
          cells.every(
            (photo, i) =>
              photo !== cells[i - columns] &&
              (i % columns === 0 || photo !== cells[i - 1]),
          ),
        ).toBe(true);
        const flip = nextFlip(deck)!;
        expect(flip.photo).not.toBe(cells[flip.index]);
        deck = finishFlip(deck, flip, true);
      }
    },
  );

  it("keeps the visible image on failure and tries another candidate", () => {
    const deck = createDeck(photos(10), 4, 2);
    const failed = nextFlip(deck)!;
    const retry = finishFlip(deck, failed, false);
    expect(retry.cells).toEqual(deck.cells);
    const next = nextFlip(retry)!;
    expect(next.photo).not.toBe(failed.photo);
    expect(nextFlip(finishFlip(retry, next, true))?.photo).toBe(failed.photo);
  });

  it("retains the same grid positions and only fills new slots on resize", () => {
    const deck = createDeck(photos(50), 8, 4);
    const playing = finishFlip(deck, nextFlip(deck)!, true);
    expect(resizeDeck(playing, 8, 4)).toBe(playing);
    const larger = resizeDeck(playing, 9, 5);
    for (let row = 0; row < 4; row++) {
      expect(larger.cells.slice(row * 9, row * 9 + 8)).toEqual(
        playing.cells.slice(row * 8, row * 8 + 8),
      );
    }
    expect(new Set(larger.cells).size).toBe(45);
    const smaller = resizeDeck(larger, 8, 4);
    expect(smaller.cells).toEqual(playing.cells);
    expect(larger.cells).not.toContain(nextFlip(smaller)?.photo);
  });

  it("removes duplicates when a smaller grid can fit distinct photos", () => {
    const wide = createDeck(photos(10), 8, 4);
    const narrow = resizeDeck(wide, 2, 4);
    expect(new Set(narrow.cells).size).toBe(8);
    const expanded = resizeDeck(narrow, 8, 4);
    expect(expanded.cells).toHaveLength(32);
    for (const [i, photo] of expanded.cells.entries()) {
      expect(photo).not.toBe(expanded.cells[i - 8]);
      if (i % 8) expect(photo).not.toBe(expanded.cells[i - 1]);
    }
  });

  it("doesn't manufacture repeats in an empty or tiny library", () => {
    expect(nextFlip(createDeck([], 8, 4))).toBeNull();
    const one = createDeck(photos(1), 8, 4);
    expect(one.cells).toHaveLength(1);
    expect(nextFlip(one)).toBeNull();
    const two = createDeck(photos(2), 8, 4);
    expect(two.cells).toHaveLength(1);
    const other = finishFlip(two, nextFlip(two)!, true);
    expect(other.cells[0]).not.toBe(two.cells[0]);
    expect(nextFlip(other)?.photo).toBe(two.cells[0]);
  });
});
