function preferredRows(width: number, height: number) {
  if (height <= 500 && width > height) return 3;
  if (width <= 600 && height > width) return 6;
  if (width <= 1024 && height > width) return 5;
  if (width / height >= 2.1) return 5;
  if (height >= 1800) return 7;
  if (height >= 1350) return 6;
  return 5;
}

export function screensaverGrid(
  width: number,
  height: number,
  photoCount: number,
  manualRows: number | null,
) {
  if (photoCount <= 2) {
    return { rows: 1, columns: 1, size: Math.max(width, height), autoRows: 1 };
  }

  // Round up so centered, square tiles cover both edges without thin gaps.
  const side = (rows: number) => Math.ceil(height / rows);
  const columns = (rows: number) => Math.ceil(width / side(rows));
  let autoRows = preferredRows(width, height);
  // Leave a spare image for the next flip when the library is large enough.
  while (autoRows > 2 && columns(autoRows) * autoRows >= photoCount) {
    autoRows--;
  }
  const rows = manualRows ?? autoRows;
  return { rows, columns: columns(rows), size: side(rows), autoRows };
}
