import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePhotoBulkActions } from "../hooks/use-photo-bulk-actions";

const { remove, update, refresh, error } = vi.hoisted(() => ({
  remove: vi.fn(),
  update: vi.fn(),
  refresh: vi.fn(),
  error: vi.fn(),
}));

vi.unmock("react");
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error } }));
vi.mock("../hooks/use-refresh-photo-queries", () => ({
  useRefreshPhotoQueries: () => refresh,
}));
vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    photos: {
      remove: { mutationOptions: () => ({ mutationFn: remove }) },
      bulkUpdate: {
        mutationKey: () => ["bulk"],
        mutationOptions: (options: object) => ({
          mutationKey: ["bulk"],
          mutationFn: update,
          ...options,
        }),
      },
    },
  }),
}));

function renderActions() {
  const replace = vi.fn();
  const capture =
    vi.fn<(actions: ReturnType<typeof usePhotoBulkActions>) => void>();
  function Capture() {
    capture(usePhotoBulkActions(["a", "b", "c"], replace));
    return null;
  }
  const client = new QueryClient();
  renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(Capture),
    ),
  );
  return { ...capture.mock.calls[0][0], replace, client };
}

describe("photo library bulk actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("window", { confirm: () => true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does not start a mutation when deletion is cancelled", () => {
    vi.stubGlobal("window", { confirm: () => false });
    const actions = renderActions();
    actions.deleteSelection();
    expect(actions.client.getMutationCache().getAll()).toHaveLength(0);
    expect(actions.replace).not.toHaveBeenCalled();
  });

  it("serializes removals, continues after errors and selects only failures", async () => {
    let finishFirst!: () => void;
    const first = new Promise<void>((resolve) => {
      finishFirst = resolve;
    });
    remove
      .mockReturnValueOnce(first)
      .mockRejectedValueOnce(new Error("Offline"));
    const actions = renderActions();
    actions.deleteSelection();
    await vi.waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
    finishFirst();
    await vi.waitFor(() => expect(actions.replace).toHaveBeenCalledWith(["b"]));
    expect(remove.mock.calls.map(([input]) => input.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith("Could not delete 1 photos");
  });

  it("retains selection when a visibility update is rejected", async () => {
    update.mockRejectedValueOnce(new Error("Choose another cover"));
    const actions = renderActions();
    actions.update({ visibility: "private" });
    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith("Choose another cover"),
    );
    expect(actions.replace).not.toHaveBeenCalled();
  });

  it("clears the selection after a successful update and refresh", async () => {
    update.mockResolvedValueOnce({ updatedCount: 3 });
    const actions = renderActions();
    actions.update({ isFavorite: false });
    await vi.waitFor(() => expect(actions.replace).toHaveBeenCalledWith([]));
    expect(update.mock.calls[0][0]).toEqual({
      ids: ["a", "b", "c"],
      isFavorite: false,
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
