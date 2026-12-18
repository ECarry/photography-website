import type { PostFormValues } from "../schemas";

function sameValue(a: unknown, b: unknown) {
  return a === b || (
    Array.isArray(a) && Array.isArray(b) &&
    a.length === b.length && a.every((tag, index) => tag === b[index])
  );
}

// Preserve edits made after submission, but accept server normalization for
// untouched fields (e.g. whitespace trimmed from titles and slugs).
export function remainingEdits(
  submitted: PostFormValues,
  current: PostFormValues,
  saved: PostFormValues,
): PostFormValues | undefined {
  const next = { ...saved };
  let changed = false;
  for (const field of Object.keys(current) as (keyof PostFormValues)[]) {
    const value = current[field];
    if (
      !sameValue(value, submitted[field]) &&
      !sameValue(value, saved[field])
    ) {
      Object.assign(next, { [field]: value });
      changed = true;
    }
  }
  return changed ? next : undefined;
}
