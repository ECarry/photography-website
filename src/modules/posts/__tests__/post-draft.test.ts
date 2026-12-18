import { describe, expect, it } from "vitest";
import { createDraftStore } from "../lib/post-draft";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
  };
}

const values = {
  title: "",
  slug: "unfinished slug",
  content: "<p>Unpublished edits</p>",
  tags: ["travel"],
  visibility: "private" as const,
};

describe("local story drafts", () => {
  it("recovers incomplete forms only for the same user and story", () => {
    const storage = memoryStorage();
    createDraftStore(storage, "alice", "a").write(values);
    expect(createDraftStore(storage, "alice", "a").draft?.values).toEqual(values);
    expect(createDraftStore(storage, "bob", "a").draft).toBeUndefined();
    expect(createDraftStore(storage, "alice", "b").draft).toBeUndefined();
    expect(createDraftStore(storage, "alice").draft).toBeUndefined();
  });

  it("does not clear another tab's newer edits when a save finishes", () => {
    const storage = memoryStorage();
    const first = createDraftStore(storage, "alice");
    first.write(values);
    const second = createDraftStore(storage, "alice");
    second.write({ ...values, title: "New edit" });
    expect(() => first.write()).toThrow();
    expect(() => first.write(values)).toThrow();
    expect(createDraftStore(storage, "alice").draft?.values.title).toBe("New edit");
    second.write();
    expect(storage.length).toBe(0);
  });

  it("ignores invalid local records and permits a fresh draft", () => {
    const storage = memoryStorage();
    createDraftStore(storage, "alice").write(values);
    storage.setItem(storage.key(0)!, "invalid json");
    const editor = createDraftStore(storage, "alice");
    expect(editor.draft).toBeUndefined();
    editor.write(values);
    expect(createDraftStore(storage, "alice").draft?.values).toEqual(values);
  });
});
