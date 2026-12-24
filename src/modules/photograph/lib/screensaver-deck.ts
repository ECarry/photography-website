export interface PhotoDeck<T> {
  cells: T[];
  order: T[];
  columns: number;
  remaining: number[];
  recent?: number[];
}

export interface PhotoFlip<T> {
  index: number;
  photo: T;
}

function shuffle<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function fits<T>(deck: PhotoDeck<T>, index: number, photo: T) {
  const { cells, columns } = deck;
  return (
    cells[index] !== photo &&
    cells[index - columns] !== photo &&
    cells[index + columns] !== photo &&
    (index % columns === 0 || cells[index - 1] !== photo) &&
    ((index + 1) % columns === 0 || cells[index + 1] !== photo)
  );
}

export function createDeck<T extends { url: string }>(
  photos: readonly T[],
  columns: number,
  rows: number,
): PhotoDeck<T> {
  // Multiple database records may point to the same image.
  const order = shuffle([
    ...new Map(photos.map((photo) => [photo.url, photo])).values(),
  ]);
  if (order.length <= 2) {
    return { columns: 1, cells: order.slice(0, 1), order, remaining: [] };
  }

  return resizeDeck(
    { order, cells: [], columns, remaining: [] },
    columns,
    rows,
  );
}

export function resizeDeck<T extends { url: string }>(
  current: PhotoDeck<T>,
  columns: number,
  rows: number,
): PhotoDeck<T> {
  const { order } = current;
  const capacity = columns * rows;
  if (
    order.length <= 2 ||
    (current.columns === columns && current.cells.length === capacity)
  )
    return current;

  const cells = new Array<T>(capacity);
  const deck: PhotoDeck<T> = { cells, order, columns, remaining: [] };
  const counts = new Map<T, number>();
  // Reserve the overlap before filling new columns, so a wider first row
  // cannot take a photo that belongs to a later row.
  current.cells.forEach((photo, index) => {
    const row = Math.floor(index / current.columns);
    const col = index % current.columns;
    if (row >= rows || col >= columns) return;
    if (capacity <= order.length && counts.has(photo)) return;
    cells[row * columns + col] = photo;
    counts.set(photo, (counts.get(photo) ?? 0) + 1);
  });

  const unused = order.filter((photo) => !counts.has(photo));
  const retired = new Set(current.cells.filter((photo) => !counts.has(photo)));
  if (retired.size) {
    // Shrinking the wall should not put just-hidden photos ahead of unseen ones.
    deck.order = [...order.filter((photo) => !retired.has(photo)), ...retired];
  }
  let cursor = 0;
  for (let index = 0; index < capacity; index++) {
    if (cells[index]) continue;
    let photo = unused[cursor++];
    if (!photo) {
      // With no spare left, new slots have at most a top and left neighbor.
      const choices = order.filter((entry) => fits(deck, index, entry));
      const min = Math.min(...choices.map((entry) => counts.get(entry)!));
      const leastUsed = choices.filter((entry) => counts.get(entry) === min);
      photo = leastUsed[Math.floor(Math.random() * leastUsed.length)];
    }
    cells[index] = photo;
    counts.set(photo, (counts.get(photo) ?? 0) + 1);
  }
  return deck;
}

export function nextFlip<T>(
  deck: PhotoDeck<T>,
  protectedIndex = -1,
  avoidDuplicates = true,
): PhotoFlip<T> | null {
  const { order, cells, columns, recent = [] } = deck;
  if (order.length < 2) return null;
  const last = recent[0];
  function penalty(i: number) {
    const age = recent.indexOf(i);
    if (age >= 0) return 5 - age;
    if (last === undefined) return 0;
    const dx = Math.abs((i % columns) - (last % columns));
    const dy = Math.abs(Math.floor(i / columns) - Math.floor(last / columns));
    return dx + dy <= 1 ? 1 : 0;
  }
  const available = cells.map((_, i) => i).filter((i) => i !== protectedIndex);
  if (!available.length) return null;
  const ranked = shuffle(available).sort((a, b) => penalty(a) - penalty(b));
  if (!avoidDuplicates) {
    const index = ranked[0];
    const choices = order.filter((p) => p !== cells[index]);
    return {
      index,
      photo: choices[Math.floor(Math.random() * choices.length)],
    };
  }
  const counts = new Map<T, number>();
  for (const photo of cells) counts.set(photo, (counts.get(photo) ?? 0) + 1);

  const unseen = order.find((photo) => !counts.has(photo));
  if (unseen && counts.size === cells.length) {
    // Visit every slot before starting a fresh round, even with one spare.
    const pending = new Set(deck.remaining);
    const index = ranked.find((i) => pending.has(i)) ?? ranked[0];
    return { index, photo: unseen };
  }

  // When the wall is full, replace overrepresented photos first. Stable
  // sorting preserves queue order among equally frequent candidates.
  const frequency = (photo: T) => counts.get(photo) ?? 0;
  const candidates = unseen
    ? [unseen]
    : [...order].sort((a, b) => frequency(a) - frequency(b));
  const slots = ranked.sort(
    (a, b) => frequency(cells[b]) - frequency(cells[a]),
  );
  for (const index of slots) {
    const photo = candidates.find((candidate) => fits(deck, index, candidate));
    if (photo !== undefined) return { index, photo };
  }
  return null;
}

export function finishFlip<T>(
  deck: PhotoDeck<T>,
  flip: PhotoFlip<T>,
  completed: boolean,
): PhotoDeck<T> {
  const { index, photo } = flip;
  const cells = completed ? deck.cells.slice() : deck.cells;
  if (completed) cells[index] = photo;
  // Queue the retired photo, or retry a failed image after other candidates.
  const queued = completed ? deck.cells[index] : photo;
  const order = deck.order.filter((entry) => entry !== queued);
  order.push(queued);
  let remaining = deck.remaining;
  if (completed && order.length > cells.length) {
    const slots = remaining.length ? remaining : cells.map((_, i) => i);
    remaining = slots.filter((i) => i !== index);
  }
  const recent = completed
    ? [index, ...(deck.recent ?? []).filter((i) => i !== index)].slice(0, 3)
    : deck.recent;
  return { ...deck, cells, order, remaining, recent };
}
