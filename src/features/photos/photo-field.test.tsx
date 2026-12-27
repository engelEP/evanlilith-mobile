import { act, screen, userEvent, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Linking } from "react-native";

import type { ImageResponse } from "@/contracts/admin-v1";
import { pendingPick } from "@/features/photos/pending-pick";
import { PendingPhotoRecovery } from "@/features/photos/pending-photo-recovery";
import { PhotoField } from "@/features/photos/photo-field";
import { PhotosField } from "@/features/photos/photos-field";
import { pictures } from "@/features/photos/test-support/fake-manipulator";
import { files } from "@/features/photos/test-support/fake-photo-files";
import {
  otherImage,
  renderWithApp,
  resetPhone,
  upload,
} from "@/features/photos/test-support/setup";
import {
  putUnfinished,
  readUnfinished,
} from "@/features/photos/unfinished-store";
import { failure, json, mockFetch } from "@/test-support/fake-fetch";
import { testImage } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/photos/test-support/fake-photo-files"),
);
jest.mock("expo-image-manipulator", () =>
  jest.requireActual("@/features/photos/test-support/fake-manipulator"),
);
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  getPendingResultAsync: jest.fn(),
  PermissionStatus: { GRANTED: "granted", DENIED: "denied" },
}));
jest.mock("expo-router", () => ({
  usePathname: () => "/products/new",
  router: { navigate: jest.fn(), back: jest.fn() },
}));

const SLOT = "product:new";
const SOURCE = "file:///cache/picked.jpg";
const KEPT = "file:///document/drafts/photos/kept.jpg";

const permission = jest.mocked(ImagePicker.requestCameraPermissionsAsync);
const camera = jest.mocked(ImagePicker.launchCameraAsync);
const library = jest.mocked(ImagePicker.launchImageLibraryAsync);
const pending = jest.mocked(ImagePicker.getPendingResultAsync);

const picked: ImagePicker.ImagePickerResult = {
  canceled: false,
  assets: [{ uri: SOURCE, width: 800, height: 1000 }],
};

const button = (name: string) => screen.getByRole("button", { name });
const field = (name: string) => screen.getByLabelText(name);
/** The one on top, such as that of a sheet over the form. */
function lastButton(name: string) {
  const found = screen.getAllByRole("button", { name }).at(-1);
  if (!found) throw new Error(name);
  return found;
}
const answer = (granted: boolean, canAskAgain = true) =>
  permission.mockResolvedValue({
    granted,
    canAskAgain,
    status: granted
      ? ImagePicker.PermissionStatus.GRANTED
      : ImagePicker.PermissionStatus.DENIED,
    expires: "never",
  });

beforeEach(() => {
  resetPhone();
  files.set(SOURCE, "raw");
  pictures.set(SOURCE, { width: 800, height: 1000 });
});

function Field({ onChange }: { onChange: (i: ImageResponse | null) => void }) {
  const [value, setValue] = useState<ImageResponse | null>(null);
  return (
    <PhotoField
      label="Foto"
      slot={SLOT}
      value={value}
      removable
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

function unfinished() {
  files.set(KEPT, "jpeg");
  putUnfinished(SLOT, {
    uri: KEPT,
    alt: { es: "", en: "" },
    state: { step: "upload" },
  });
}

it("asks for the camera only on press and offers the library", async () => {
  answer(false);
  library.mockResolvedValue({ canceled: true, assets: null });
  const user = userEvent.setup();
  await renderWithApp(<Field onChange={jest.fn()} />);
  expect(permission).not.toHaveBeenCalled();

  await user.press(button("Tomar foto"));
  expect(screen.getByText("La cámara no está permitida")).toBeOnTheScreen();
  expect(camera).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("button", { name: "Abrir ajustes" }),
  ).not.toBeOnTheScreen();

  await user.press(lastButton("Elegir del teléfono"));
  expect(library).toHaveBeenCalled();
});

it("offers the settings when it cannot ask again", async () => {
  answer(false, false);
  const settings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  const user = userEvent.setup();
  await renderWithApp(<Field onChange={jest.fn()} />);
  await user.press(button("Tomar foto"));
  await user.press(button("Abrir ajustes"));
  expect(settings).toHaveBeenCalled();
});

it("picks, asks for both descriptions, uploads and gives the photo", async () => {
  answer(true);
  camera.mockResolvedValue(picked);
  const calls = mockFetch((call) =>
    call.url.endsWith("/uploads") ? json(upload, 201) : json(testImage, 201),
  );
  const onChange = jest.fn();
  const user = userEvent.setup();
  await renderWithApp(<Field onChange={onChange} />);

  await user.press(button("Tomar foto"));
  expect(camera).toHaveBeenCalledWith({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [4, 5],
    exif: false,
  });
  expect(pendingPick.read()).toBeNull();

  await user.press(button("Subir foto"));
  expect(screen.getAllByText("Falta este dato. Complétalo.")).toHaveLength(2);
  expect(calls.filter((call) => call.method === "POST")).toHaveLength(0);

  await user.type(field("Descripción de la foto, Español"), "Uñas");
  expect(screen.getAllByText("Falta este dato. Complétalo.")).toHaveLength(1);
  await user.press(button("Subir foto"));
  expect(calls.filter((call) => call.method === "POST")).toHaveLength(0);

  await user.type(field("Descripción de la foto, English"), "Nails");
  const uri = readUnfinished(SLOT)?.uri ?? "";
  await user.press(button("Subir foto"));

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(testImage));
  expect(readUnfinished(SLOT)).toBeNull();
  expect(files.has(uri)).toBe(false);
});

it("keeps everything after a failure and offers to retry", async () => {
  unfinished();
  let images = 0;
  mockFetch((call) => {
    if (call.url.endsWith("/uploads")) return json(upload, 201);
    if (call.method === "GET") return json({ images: [], nextCursor: null });
    images += 1;
    return images === 1
      ? failure(503, "STORAGE_UNAVAILABLE")
      : json(testImage, 201);
  });
  const onChange = jest.fn();
  const user = userEvent.setup();
  await renderWithApp(<Field onChange={onChange} />);

  await user.press(button("Continuar"));
  await user.type(field("Descripción de la foto, Español"), "Uñas");
  await user.type(field("Descripción de la foto, English"), "Nails");
  await user.press(button("Subir foto"));
  expect(await screen.findByText("No se pudo subir la foto")).toBeOnTheScreen();
  expect(readUnfinished(SLOT)?.alt).toEqual({ es: "Uñas", en: "Nails" });

  await user.press(button("Reintentar"));
  await waitFor(() => expect(onChange).toHaveBeenCalledWith(testImage));
});

it("asks before discarding an unfinished photo", async () => {
  unfinished();
  const user = userEvent.setup();
  await renderWithApp(<Field onChange={jest.fn()} />);
  expect(
    screen.queryByRole("button", { name: "Tomar foto" }),
  ).not.toBeOnTheScreen();

  await user.press(button("Descartar foto"));
  expect(files.has(KEPT)).toBe(true);
  await user.press(lastButton("Descartar foto"));
  expect(files.has(KEPT)).toBe(false);
  expect(button("Tomar foto")).toBeOnTheScreen();
});

describe("PendingPhotoRecovery", () => {
  it("gives the photo to the form that asked and goes there", async () => {
    pendingPick.write({ slot: SLOT, route: "/products/new" });
    pending.mockResolvedValue(picked);
    files.set("file:///document/drafts/photos/old.jpg", "left behind");
    await renderWithApp(<PendingPhotoRecovery />);

    await waitFor(() =>
      expect(router.navigate).toHaveBeenCalledWith({
        pathname: "/products/[id]",
        params: { id: "new" },
      }),
    );
    expect(readUnfinished(SLOT)?.state).toEqual({ step: "upload" });
    expect(files.has("file:///document/drafts/photos/old.jpg")).toBe(false);
    expect(
      screen.getByText("Recuperamos tu foto. Falta subirla."),
    ).toBeOnTheScreen();
  });

  it("refuses a route that is not of a photo form", async () => {
    pendingPick.write({ slot: SLOT, route: "/settings" });
    pending.mockResolvedValue(picked);
    await renderWithApp(<PendingPhotoRecovery />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(router.navigate).not.toHaveBeenCalled();
    expect(readUnfinished(SLOT)).toBeNull();
  });
});

describe("PhotosField", () => {
  const one = otherImage(1, "Uno");
  const two = otherImage(2, "Dos");
  const three = otherImage(3, "Tres");

  async function renderPhotos(value: ImageResponse[], max = 3) {
    const onChange = jest.fn();
    mockFetch(() => json({ images: [one, two, three], nextCursor: null }));
    await renderWithApp(
      <PhotosField
        label="Fotos"
        slot="category:new"
        value={value}
        max={max}
        onChange={onChange}
      />,
    );
    return onChange;
  }

  it("moves and removes", async () => {
    const onChange = await renderPhotos([one, two]);
    const user = userEvent.setup();
    expect(button("Mover a la izquierda: Uno")).toBeDisabled();
    await user.press(button("Mover a la derecha: Uno"));
    expect(onChange).toHaveBeenLastCalledWith([two, one]);
    await user.press(button("Quitar: Uno"));
    expect(onChange).toHaveBeenLastCalledWith([two]);
  });

  it("offers nothing more at the maximum", async () => {
    await renderPhotos([one, two], 2);
    expect(screen.getByText("Ya tienes el máximo de 2 fotos.")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Usar una ya subida" }),
    ).not.toBeOnTheScreen();
  });

  it("adds uploaded photos without repeats and up to the maximum", async () => {
    const onChange = await renderPhotos([one], 2);
    const user = userEvent.setup();
    await user.press(button("Usar una ya subida"));
    const choice = (name: string) => screen.getByRole("checkbox", { name });
    await screen.findByRole("checkbox", { name: "Dos" });
    expect(
      screen.queryByRole("checkbox", { name: "Uno" }),
    ).not.toBeOnTheScreen();

    await user.press(choice("Dos"));
    expect(choice("Dos")).toBeChecked();
    expect(choice("Tres")).toBeDisabled();
    await user.press(button("Agregar 1"));
    expect(onChange).toHaveBeenCalledWith([one, two]);
  });
});

it("edits the description of an uploaded photo, with a warning", async () => {
  const saved = { ...testImage, alt: { es: "Nueva", en: "Test photo" } };
  const calls = mockFetch(() => json(saved));
  const onChange = jest.fn();
  const user = userEvent.setup();
  await renderWithApp(
    <PhotoField
      label="Foto"
      slot={SLOT}
      value={testImage}
      onChange={onChange}
    />,
  );
  expect(
    screen.queryByRole("button", { name: "Quitar foto" }),
  ).not.toBeOnTheScreen();

  await user.press(button("Editar descripción"));
  expect(
    screen.getByText("Cambia en todos los lugares donde se usa esta foto."),
  ).toBeOnTheScreen();
  await user.clear(field("Descripción de la foto, Español"));
  await user.type(field("Descripción de la foto, Español"), "Nueva");
  await user.press(button("Guardar"));

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(saved));
  expect(calls[0]?.method).toBe("PATCH");
  expect(calls[0]?.body).toEqual({ alt: saved.alt });
});
