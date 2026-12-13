export async function deleteSelectedPhotos(
  ids: readonly string[],
  remove: (input: { id: string }) => Promise<unknown>,
) {
  const failed: string[] = [];
  // Each removal may change the same city's cover and photo count.
  for (const id of ids) {
    try {
      await remove({ id });
    } catch {
      failed.push(id);
    }
  }
  return { deletedCount: ids.length - failed.length, failed };
}
