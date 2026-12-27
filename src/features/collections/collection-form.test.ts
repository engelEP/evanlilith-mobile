import {
  collectionChanges,
  toFormValues,
  validateCollection,
} from "@/features/collections/collection-form";
import { applyOrder } from "@/lib/apply-order";
import {
  sameColorNeighbours,
  sameColorPairs,
} from "@/features/collections/same-color-neighbours";
import {
  otherImage,
  testCategory,
} from "@/features/collections/test-collections";
import { testImage } from "@/test-support/fixtures";

const loaded = testCategory("a");
const initial = toFormValues(loaded);

function valid(values: typeof initial) {
  const result = validateCollection(values);
  if (result.errors) throw new Error("expected valid values");
  return result.data;
}

it("sends nothing when nothing changed, also after trimming", () => {
  const data = valid({
    ...initial,
    name: { es: ` ${initial.name.es} `, en: initial.name.en },
  });
  expect(collectionChanges(initial, data)).toBeNull();
});

it("sends only the difference, with texts and photos whole", () => {
  const data = valid({
    ...initial,
    name: { es: "Otra", en: initial.name.en },
    images: [otherImage, testImage],
  });
  expect(collectionChanges(initial, data)).toEqual({
    name: { es: "Otra", en: initial.name.en },
    imageIds: [otherImage.id, testImage.id],
  });
});

it("requires both languages, the color and a photo", () => {
  expect(validateCollection(toFormValues(null)).errors).toEqual({
    "name.es": "REQUIRED",
    "name.en": "REQUIRED",
    "description.es": "REQUIRED",
    "description.en": "REQUIRED",
    theme: "REQUIRED",
    imageIds: "REQUIRED",
  });
});

it("takes at most three photos", () => {
  const image = (end: number) => ({
    ...testImage,
    id: `33333333-3333-4333-8333-33333333333${end}`,
  });
  const three = [image(0), image(1), image(2)];
  expect(validateCollection({ ...initial, images: three }).errors).toBe(
    undefined,
  );
  expect(
    validateCollection({ ...initial, images: [...three, image(4)] }).errors,
  ).toEqual({ imageIds: "TOO_LONG" });
});

describe("neighbours with the same color", () => {
  const first = testCategory("a", { theme: "PETAL" });
  const second = testCategory("b", { theme: "PETAL" });
  const third = testCategory("c", { theme: "MIST" });
  const list = [first, second, third];
  const ids = (items: { id: string }[]) => items.map((item) => item.id);

  it("finds the pairs of a list", () => {
    expect(sameColorPairs(list).map(ids)).toEqual([[first.id, second.id]]);
  });

  it("follows the order", () => {
    const moved = applyOrder(list, [first.id, third.id, second.id]);
    expect(sameColorPairs(moved)).toEqual([]);
  });

  it("looks at both sides of one being edited", () => {
    expect(ids(sameColorNeighbours(list, second.id, "MIST"))).toEqual([
      third.id,
    ]);
    expect(sameColorNeighbours(list, third.id, "MIST")).toEqual([]);
  });

  it("puts a new one at the end", () => {
    expect(ids(sameColorNeighbours(list, "new", "MIST"))).toEqual([third.id]);
    expect(sameColorNeighbours(list, "new", "PETAL")).toEqual([]);
  });
});
