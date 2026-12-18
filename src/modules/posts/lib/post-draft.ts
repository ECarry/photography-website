import { z } from "zod";
import { postFormSchema, type PostFormValues } from "../schemas";

// An incomplete title or slug must not prevent recovery.
const draftSchema = z.object({
  savedAt: z.number(),
  values: postFormSchema.extend({ title: z.string(), slug: z.string() }),
});

export type PostDraft = z.infer<typeof draftSchema>;

export function createDraftStore(storage: Storage, userId: string, postId?: string) {
  const key = `story-draft:v1:${encodeURIComponent(userId)}:${postId ?? "new"}`;
  let previous = storage.getItem(key);
  let draft: PostDraft | undefined;
  if (previous) {
    try {
      draft = draftSchema.parse(JSON.parse(previous));
    } catch {
      // Ignore malformed local data without blocking the editor.
    }
  }

  function write(values?: PostFormValues) {
    // Never erase a draft written by another tab since this editor opened.
    if (storage.getItem(key) !== previous) {
      throw new Error("Another tab changed this draft.");
    }
    if (values) {
      const raw = JSON.stringify({ savedAt: Date.now(), values });
      storage.setItem(key, raw);
      previous = raw;
    } else {
      storage.removeItem(key);
      previous = null;
    }
  }

  return { draft, write };
}
