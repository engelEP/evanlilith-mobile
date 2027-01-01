import { z } from "zod";

import { changedFields } from "@/lib/changed-fields";
import { draftKeys, readDraft, removeAllDrafts, saveDraft } from "@/lib/drafts";
import { jsonFile } from "@/lib/json-file";
import { files } from "@/test-support/fake-file-system";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);

const schema = z.object({ name: z.string() });

beforeEach(() => files.clear());

test("writes, reads and removes", () => {
  const file = jsonFile(schema, "a.json");
  file.write({ name: "x" });
  expect(file.read()).toEqual({ name: "x" });
  expect(files.size).toBe(1);
  file.remove();
  expect(file.read()).toBeNull();
});

test.each(["{not json", '{"name":1}'])(
  "treats %p as absent and deletes it",
  (content) => {
    files.set("file:///document/a.json", content);
    expect(jsonFile(schema, "a.json").read()).toBeNull();
    expect(files.size).toBe(0);
  },
);

test("keeps drafts apart and removes them all", () => {
  saveDraft(draftKeys.product("new"), { name: "a" });
  saveDraft(draftKeys.site("contact"), { name: "b" });
  expect(readDraft(draftKeys.product("new"), schema)).toEqual({ name: "a" });
  removeAllDrafts();
  expect(readDraft(draftKeys.site("contact"), schema)).toBeNull();
});

test("returns only what changed, at the depth the API accepts", () => {
  const initial = {
    name: { es: "a", en: "b" },
    price: { amount: "1", currency: "USD" },
    featured: false,
    ids: ["1", "2"],
    imageId: "x" as string | null,
  };
  expect(changedFields(initial, initial, ["name"])).toEqual({});
  expect(
    changedFields(
      initial,
      {
        ...initial,
        name: { es: "a", en: "c" },
        price: { amount: "2", currency: "USD" },
        ids: ["2", "1"],
        imageId: null,
      },
      ["name"],
    ),
  ).toEqual({
    name: { en: "c" },
    price: { amount: "2", currency: "USD" },
    ids: ["2", "1"],
    imageId: null,
  });
});
