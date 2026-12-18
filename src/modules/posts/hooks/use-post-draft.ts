import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { createDraftStore, type PostDraft } from "../lib/post-draft";
import type { PostFormValues } from "../schemas";

function warnStorage() {
  toast.error("Local draft unavailable. Save your story before leaving.", {
    id: "story-draft-error",
    duration: Infinity,
  });
}

export function usePostDraft(
  form: UseFormReturn<PostFormValues>,
  userId?: string,
  postId?: string,
) {
  const [draft, setDraft] = useState<PostDraft>();
  const store = useRef<ReturnType<typeof createDraftStore> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const { subscribe, getValues, reset } = form;

  function clear() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    try {
      store.current?.write();
    } catch {
      warnStorage();
    }
  }

  useEffect(() => {
    if (!userId) return;
    let active = true;
    try {
      const local = createDraftStore(window.localStorage, userId, postId);
      store.current = local;
      if (local.draft) {
        queueMicrotask(() => {
          if (active) setDraft(local.draft);
        });
      }
    } catch {
      warnStorage();
      return;
    }

    function flush() {
      if (timer.current === undefined) return;
      window.clearTimeout(timer.current);
      timer.current = undefined;
      try {
        store.current?.write(getValues());
      } catch {
        warnStorage();
      }
    }

    let wasDirty = false;
    const unsubscribe = subscribe({
      formState: { values: true, isDirty: true },
      callback: ({ isDirty }) => {
        if (!isDirty) {
          if (wasDirty) clear();
          wasDirty = false;
          return;
        }
        wasDirty = true;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 1000);
      },
    });
    function onVisibilityChange() {
      if (document.hidden) flush();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", flush);
    return () => {
      active = false;
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [getValues, postId, subscribe, userId]);

  function resolve(restore: boolean) {
    if (restore && draft) reset(draft.values, { keepDefaultValues: true });
    else clear();
    setDraft(undefined);
  }

  return { draft, resolve, clear };
}
