import { PHOTO_MAX_BYTES } from "@/contracts/admin-v1";
import { parsePhotoRoute } from "@/features/photos/photo-route";
import { processPhoto } from "@/features/photos/process-photo";
import {
  operations,
  pictures,
} from "@/features/photos/test-support/fake-manipulator";
import { files, sizes } from "@/features/photos/test-support/fake-photo-files";
import { resetPhone } from "@/features/photos/test-support/setup";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/photos/test-support/fake-photo-files"),
);
jest.mock("expo-image-manipulator", () =>
  jest.requireActual("@/features/photos/test-support/fake-manipulator"),
);

const SOURCE = "file:///cache/picked.jpg";

function picked(width: number, height: number) {
  files.set(SOURCE, "raw");
  pictures.set(SOURCE, { width, height });
}

beforeEach(resetPhone);

it("crops, shrinks, saves as JPEG and keeps only the kept file", async () => {
  picked(4000, 3000);
  const uri = await processPhoto(SOURCE);

  expect(operations).toEqual([
    { crop: { originX: 800, originY: 0, width: 2400, height: 3000 } },
    { resize: { width: 1280, height: 1600 } },
    { save: { compress: 0.85, format: "jpeg" } },
  ]);
  expect(uri.startsWith("file:///document/drafts/photos/")).toBe(true);
  expect([...files.keys()]).toEqual([uri]);
});

it("does not enlarge a small picture", async () => {
  picked(400, 500);
  await processPhoto(SOURCE);
  expect(operations).toEqual([{ save: { compress: 0.85, format: "jpeg" } }]);
});

it("refuses a picture under 200 pixels once cropped", async () => {
  picked(1000, 199);
  await expect(processPhoto(SOURCE)).rejects.toMatchObject({
    problem: "tooSmall",
  });
  expect(files.size).toBe(0);
});

it("refuses a file over the limit", async () => {
  picked(800, 1000);
  const real = Map.prototype.get.bind(sizes);
  jest
    .spyOn(sizes, "get")
    .mockImplementation((uri) =>
      uri.includes("saved-") ? PHOTO_MAX_BYTES + 1 : real(uri),
    );
  await expect(processPhoto(SOURCE)).rejects.toMatchObject({
    problem: "tooLarge",
  });
  expect(files.size).toBe(0);
});

it("says when a file cannot be read", async () => {
  await expect(processPhoto(SOURCE)).rejects.toMatchObject({
    problem: "unreadable",
  });
});

describe("parsePhotoRoute", () => {
  const id = "22222222-2222-4222-8222-222222222222";

  it("takes the screens with a photo", () => {
    expect(parsePhotoRoute("/gallery")).toBe("/gallery");
    expect(parsePhotoRoute("/products/new")).toEqual({
      pathname: "/products/[id]",
      params: { id: "new" },
    });
    expect(parsePhotoRoute(`/collections/${id}`)).toEqual({
      pathname: "/collections/[id]",
      params: { id },
    });
  });

  it.each([
    "/sign-in",
    "/settings",
    "/products/order",
    "/products/new/extra",
    "https://evil.test/products/new",
    "/constructor/new",
    "/dev/components",
    "",
  ])("refuses %s", (route) => {
    expect(parsePhotoRoute(route)).toBeNull();
  });
});
