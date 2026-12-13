import { logger } from "@/lib/logger";

interface Upload {
  key: string;
  deleteToken?: string;
}

export function createPendingUploads(
  remove: (upload: Upload) => Promise<unknown>,
) {
  const pending = new Map<string, Upload>();
  let mounted = false;
  let saving: Upload | undefined;

  async function discard(key: string) {
    const upload = pending.get(key);
    if (!upload) return false;
    pending.delete(key);
    try {
      await remove(upload);
      return true;
    } catch (error) {
      if (mounted) pending.set(key, upload);
      logger.error("Photo upload cleanup failed", error, { key });
      return false;
    }
  }

  function mount() {
    mounted = true;
    return () => {
      mounted = false;
      for (const key of pending.keys()) void discard(key);
    };
  }

  function track(upload: Upload) {
    pending.set(upload.key, upload);
    // A direct upload can finish after the modal has closed.
    if (!mounted) void discard(upload.key);
  }

  // Reserve the file synchronously so unmount cannot remove it during creation.
  function beginSave(key: string) {
    if (saving || !mounted) return false;
    saving = pending.get(key);
    if (!saving) return false;
    pending.delete(key);
    return true;
  }

  function commit() {
    saving = undefined;
  }

  async function rollback() {
    if (!saving) return false;
    const upload = saving;
    saving = undefined;
    pending.set(upload.key, upload);
    return discard(upload.key);
  }

  return {
    mount,
    track,
    discard,
    beginSave,
    commit,
    rollback,
    isMounted: () => mounted,
  };
}
