import { act, screen, userEvent } from "@testing-library/react-native";

import { GALLERY_MAX } from "@/features/gallery/gallery-limits";
import { GalleryScreen } from "@/features/gallery/gallery-screen";
import {
  otherImage,
  renderWithApp,
  resetPhone,
} from "@/features/photos/test-support/setup";
import { DRAFT_DELAY_MS } from "@/hooks/use-form-draft";
import { draftKeys, readDraft, saveDraft } from "@/lib/drafts";
import { failure, json, mockFetch, type Call } from "@/test-support/fake-fetch";
import { z } from "zod";
import { moveRow, rowNames } from "@/test-support/drag-handle";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/photos/test-support/fake-photo-files"),
);
jest.mock("expo-image-picker", () => ({}));
jest.mock("expo-image-manipulator", () => ({}));
jest.mock("expo-router", () => ({
  usePathname: () => "/gallery",
  router: { back: jest.fn() },
}));
jest.mock("expo-haptics", () => ({
  AndroidHaptics: {},
  performAndroidHapticsAsync: () => Promise.resolve(),
}));

const one = otherImage(1, "Uno");
const two = otherImage(2, "Dos");

const button = (name: string) => screen.getByRole("button", { name });
const puts = (calls: Call[]) => calls.filter((call) => call.method === "PUT");
const draft = () => readDraft(draftKeys.gallery, z.unknown());
const wait = () =>
  act(
    () => new Promise((resolve) => setTimeout(resolve, DRAFT_DELAY_MS + 100)),
  );

function api(
  gallery = [one, two],
  put: (call: Call) => Response = (call) => json({ images: order(call.body) }),
) {
  return mockFetch((call) => {
    if (call.method === "PUT") return put(call);
    return json({ images: gallery, nextCursor: null });
  });
}

function order(body: unknown) {
  const { imageIds } = z.object({ imageIds: z.array(z.string()) }).parse(body);
  return imageIds.flatMap((id) => [one, two].find((i) => i.id === id) ?? []);
}

async function open() {
  await renderWithApp(<GalleryScreen />);
  await screen.findByText("Uno");
  return userEvent.setup();
}

beforeEach(resetPhone);

it("takes the limit from the contract", () => {
  expect(GALLERY_MAX).toBe(60);
});

it("saves the whole list in order, only after a change", async () => {
  const calls = api();
  const user = await open();
  expect(button("Guardar galería")).toBeDisabled();

  await moveRow("Uno", "down");
  expect(screen.getByText("Tienes cambios sin guardar")).toBeOnTheScreen();
  await user.press(button("Guardar galería"));

  expect(await screen.findByText("Se guardó la galería")).toBeOnTheScreen();
  expect(puts(calls)[0]?.body).toEqual({ imageIds: [two.id, one.id] });
  expect(button("Guardar galería")).toBeDisabled();
  await wait();
  expect(draft()).toBeNull();
});

it("removes without asking, and undoes it", async () => {
  api();
  const user = await open();
  await user.press(button("Quitar: Uno"));
  expect(screen.queryByText("Uno")).not.toBeOnTheScreen();
  await user.press(button("Deshacer"));
  expect(screen.getByText("Uno")).toBeOnTheScreen();
  expect(button("Guardar galería")).toBeDisabled();
});

it("cannot save an empty gallery", async () => {
  api();
  const user = await open();
  await user.press(button("Quitar: Uno"));
  await user.press(button("Quitar: Dos"));
  expect(button("Guardar galería")).toBeDisabled();
  expect(
    screen.getByText("La galería necesita al menos una foto para guardarla."),
  ).toBeOnTheScreen();
});

it("keeps unsaved changes as a draft", async () => {
  api();
  const user = await open();
  await user.press(button("Quitar: Uno"));
  await wait();
  expect(draft()).toEqual({ images: [two] });
});

it("restores a draft, says so and discards it", async () => {
  saveDraft(draftKeys.gallery, { images: [two, one] });
  api();
  const user = await open();
  expect(screen.getByText("Recuperamos cambios sin guardar")).toBeOnTheScreen();
  expect(rowNames()).toEqual(["Dos", "Uno"]);

  await user.press(button("Descartar cambios"));
  expect(rowNames()).toEqual(["Uno", "Dos"]);
  expect(draft()).toBeNull();
});

it("keeps the list after a failed save", async () => {
  api([one, two], () => failure(503, "STORAGE_UNAVAILABLE"));
  const user = await open();
  await moveRow("Uno", "down");
  await user.press(button("Guardar galería"));
  expect(await screen.findByText("No se pudo guardar")).toBeOnTheScreen();
  expect(rowNames()).toEqual(["Dos", "Uno"]);
  expect(button("Guardar galería")).toBeEnabled();
});

it("keeps the list when one of its photos is refused", async () => {
  api([one, two], () =>
    failure(400, "VALIDATION_FAILED", { imageIds: "INVALID" }),
  );
  const user = await open();
  await moveRow("Uno", "down");
  await user.press(button("Guardar galería"));
  expect(
    await screen.findByText("La galería cambió en otro lugar"),
  ).toBeOnTheScreen();
  expect(rowNames()).toEqual(["Dos", "Uno"]);
});

it("keeps the list and explains a conflict", async () => {
  api([one, two], () => failure(409, "CONFLICT"));
  const user = await open();
  await moveRow("Uno", "down");
  await user.press(button("Guardar galería"));
  expect(
    await screen.findByText("La galería cambió en otro lugar"),
  ).toBeOnTheScreen();
  expect(rowNames()).toEqual(["Dos", "Uno"]);
});
