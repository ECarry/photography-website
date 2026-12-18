import { describe, expect, it } from "vitest";
import { remainingEdits } from "../lib/post-save";
import { postFormSchema } from "../schemas";

const submitted = {
  title: " Kyoto ",
  slug: "kyoto",
  tags: ["travel"],
  visibility: "private" as const,
  content: "<p>First version</p>",
};
const saved = postFormSchema.parse(submitted);

describe("delayed story saves", () => {
  it("accepts normalized values without treating copied tags as edits", () => {
    expect(remainingEdits(submitted, structuredClone(submitted), saved)).toBeUndefined();
  });

  it("preserves later edits and intentional removals alongside normalized fields", () => {
    const current = { ...submitted, tags: [], content: "", slug: "new-slug" };
    expect(remainingEdits(submitted, current, saved)).toEqual({
      ...current,
      title: "Kyoto",
    });
  });

  it("does not retain a draft if edits already match the server response", () => {
    expect(remainingEdits(submitted, saved, saved)).toBeUndefined();
  });
});
