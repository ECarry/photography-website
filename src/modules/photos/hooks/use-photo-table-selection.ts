import { useState } from "react";
import type { photoGetMany } from "../types";

export function usePhotoTableSelection(items: photoGetMany) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  // Refetches can remove rows without changing the current filter or page.
  const ids = items.filter(({ id }) => selected.has(id)).map(({ id }) => id);

  function select(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function selectAll(checked: boolean) {
    setSelected(new Set(checked ? items.map(({ id }) => id) : []));
  }

  function replace(ids: string[]) {
    setSelected(new Set(ids));
  }

  return {
    ids,
    select,
    selectAll,
    replace,
    isSelected: (id: string) => selected.has(id),
  };
}
