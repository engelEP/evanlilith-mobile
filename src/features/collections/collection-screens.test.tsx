import {
  onlineManager,
  QueryClientProvider,
  type QueryClient,
} from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { router, usePreventRemove } from "expo-router";
import type { ReactElement, ReactNode } from "react";

import { setTokenSource } from "@/api/client";
import { createQueryClient } from "@/api/query-client";
import { MessageProvider } from "@/components/message-provider";
import { NEW_ITEM } from "@/constants/routes";
import type { CategoryResponse } from "@/contracts/admin-v1";
import { CollectionListScreen } from "@/features/collections/collection-list-screen";
import { CollectionOrderScreen } from "@/features/collections/collection-order-screen";
import { CollectionScreen } from "@/features/collections/collection-screen";
import { testCategory } from "@/features/collections/test-collections";
import { failure, json, mockFetch, type Call } from "@/test-support/fake-fetch";
import { files } from "@/test-support/fake-file-system";
import { testImage } from "@/test-support/fixtures";
import { TestProviders } from "@/test-support/test-providers";
import { moveRow } from "@/test-support/drag-handle";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  usePreventRemove: jest.fn(() => () => undefined),
}));
// The photos have their own tests: here, one button that adds one.
jest.mock("@/features/photos/photos-field", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  const { testImage: image } = jest.requireActual("@/test-support/fixtures");
  return {
    PhotosField: ({
      slot,
      max,
      error,
      onChange,
    }: {
      slot: string;
      max: number;
      error?: string;
      onChange: (images: unknown[]) => void;
    }) => (
      <>
        <Pressable accessibilityRole="button" onPress={() => onChange([image])}>
          <Text>Agregar foto de prueba</Text>
        </Pressable>
        <Text>{`${slot} máximo ${max}`}</Text>
        {error !== undefined && <Text>{error}</Text>}
      </>
    ),
  };
});

const first = testCategory("a", { theme: "PETAL" });
const second = testCategory("b", { theme: "MIST" });

interface Server {
  categories: CategoryResponse[];
  /** Answers a write; the default succeeds. */
  write?: (call: Call) => Response | Promise<Response>;
}

async function settle(client: QueryClient) {
  await waitFor(() => expect(client.isFetching()).toBe(0));
  // Query tells its observers in a later task.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

async function setup(element: ReactElement, server: Partial<Server> = {}) {
  const state: Server = {
    categories: [first, second],
    ...server,
  };
  const calls = mockFetch((call) => {
    if (call.method !== "GET") {
      if (state.write) return state.write(call);
      if (call.method === "DELETE") return json({});
      if (call.url.endsWith("/order")) {
        return json({ categories: state.categories });
      }
      return json(first, call.method === "POST" ? 201 : 200);
    }
    return json({ categories: state.categories });
  });
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders>
      <QueryClientProvider client={client}>
        <MessageProvider>{children}</MessageProvider>
      </QueryClientProvider>
    </TestProviders>
  );
  await render(element, { wrapper });
  // Twice: what the first answers show can ask for more.
  await settle(client);
  await settle(client);
  const writes = () => calls.filter((call) => call.method !== "GET");
  return { state, calls, writes, client };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const input = (name: string) => screen.getByLabelText(name);
const type = (name: string, text: string) =>
  fireEvent.changeText(input(name), text);

async function fillNew(name = "Nueva") {
  await type("Nombre, Español", name);
  await type("Nombre, English", "New");
  await type("Descripción, Español", "Texto");
  await type("Descripción, English", "Text");
  await fireEvent.press(screen.getByRole("radio", { name: "Lavanda" }));
  await press("Agregar foto de prueba");
}

beforeEach(() => {
  files.clear();
  onlineManager.setOnline(true);
  setTokenSource({
    getAccessToken: async () => "token",
    refresh: async () => "token",
    endSession: async () => undefined,
  });
});

describe("list", () => {
  it("shows each collection with its photos and products", async () => {
    await setup(<CollectionListScreen />, {
      categories: [{ ...first, productCount: 1 }, second],
    });
    expect(button("Colección a, Pétalo, 1 foto, 1 producto")).toBeOnTheScreen();
    expect(
      button("Colección b, Niebla, 1 foto, 0 productos"),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Dos vecinas comparten color")).toBeNull();
  });

  it("warns about neighbours and offers the empty action", async () => {
    await setup(<CollectionListScreen />, {
      categories: [first, testCategory("b", { theme: "PETAL" })],
    });
    expect(screen.getByText("Dos vecinas comparten color")).toBeOnTheScreen();
  });

  it("is empty with one action", async () => {
    await setup(<CollectionListScreen />, { categories: [] });
    await press("Nueva colección");
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/collections/[id]",
      params: { id: NEW_ITEM },
    });
  });
});

describe("new collection", () => {
  const renderNew = (server?: Partial<Server>) =>
    setup(<CollectionScreen id={NEW_ITEM} />, server);

  it("shows what is missing and sends nothing", async () => {
    const { writes } = await renderNew();
    expect(screen.getByText("category:new máximo 3")).toBeOnTheScreen();
    await type("Nombre, Español", "Nueva");
    await press("Crear colección");
    expect(screen.getAllByText("Falta este dato. Complétalo.")).toHaveLength(5);
    expect(screen.getByText(/Revisa: Nombre \(English\)/)).toBeOnTheScreen();
    expect(writes()).toHaveLength(0);
    await type("Nombre, English", "New");
    expect(screen.getAllByText("Falta este dato. Complétalo.")).toHaveLength(4);
  });

  it("warns about the last one without blocking, and creates", async () => {
    const { writes } = await renderNew({
      categories: [first, testCategory("b", { theme: "LAVENDER" })],
    });
    await fillNew();
    expect(screen.getByText(/Al lado queda Colección b/)).toBeOnTheScreen();
    await press("Crear colección");
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(screen.getByText("Se creó la colección")).toBeOnTheScreen();
    expect(writes()[0]?.body).toEqual({
      id: expect.any(String),
      name: { es: "Nueva", en: "New" },
      description: { es: "Texto", en: "Text" },
      theme: "LAVENDER",
      imageIds: [testImage.id],
    });
    expect(files.size).toBe(0);
  });

  it("saves once on a double press", async () => {
    let answer: (response: Response) => void = () => undefined;
    const { writes } = await renderNew({
      write: () => new Promise((resolve) => (answer = resolve)),
    });
    await fillNew();
    await press("Crear colección");
    await press("Crear colección");
    expect(writes()).toHaveLength(1);
    await act(async () => answer(json(first, 201)));
  });

  it("shows the errors of the server next to their field", async () => {
    await renderNew({
      write: () => failure(400, "VALIDATION_FAILED", { "name.en": "INVALID" }),
    });
    await fillNew();
    await press("Crear colección");
    expect(
      await screen.findByText("No es válido. Revísalo."),
    ).toBeOnTheScreen();
    expect(input("Nombre, English").props.accessibilityHint).toBe(
      "No es válido. Revísalo.",
    );
    expect(input("Nombre, Español").props.value).toBe("Nueva");
  });

  it("sends the same id again after a lost answer", async () => {
    const { state, writes } = await renderNew({
      write: () => Promise.reject(new Error("offline")),
    });
    await fillNew();
    await press("Crear colección");
    await screen.findByText("No se pudo crear");
    state.write = undefined;
    await press("Crear colección");
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(writes()).toHaveLength(2);
    expect(writes()[1]?.body).toEqual(writes()[0]?.body);
  });

  it("guards unsaved changes and discarding deletes the draft", async () => {
    await renderNew();
    jest.useFakeTimers();
    expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(false);
    await type("Nombre, Español", "A medias");
    await act(() => jest.advanceTimersByTime(1000));
    expect(files.size).toBe(1);
    expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(true);
    const leave = jest.mocked(usePreventRemove).mock.lastCall?.[1];
    await act(() =>
      leave?.({ data: { action: { type: "GO_BACK" } }, repeat: jest.fn() }),
    );
    await press("Descartar");
    expect(files.size).toBe(0);
    jest.useRealTimers();
  });
});

describe("existing collection", () => {
  const renderFirst = (server?: Partial<Server>) =>
    setup(<CollectionScreen id={first.id} />, server);

  it("sends only what changed", async () => {
    const { writes } = await renderFirst();
    await type("Nombre, English", "Renamed");
    await press("Guardar cambios");
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(writes()[0]).toMatchObject({
      method: "PATCH",
      body: { name: { es: "Colección a", en: "Renamed" } },
    });
    expect(writes()[0]?.body).not.toHaveProperty("theme");
    expect(writes()[0]?.body).not.toHaveProperty("imageIds");
  });

  it("sends no request without changes", async () => {
    const { writes } = await renderFirst();
    await press("Guardar cambios");
    expect(router.back).toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });

  it("warns with a neighbour of the current order", async () => {
    await renderFirst();
    expect(screen.queryByText(/Al lado queda/)).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: "Niebla" }));
    expect(screen.getByText(/Al lado queda Colección b/)).toBeOnTheScreen();
  });

  it("cannot be deleted with products, and says how many", async () => {
    const { writes } = await renderFirst({
      categories: [{ ...first, productCount: 2 }, second],
    });
    await press("Eliminar colección");
    expect(screen.getByText(/Tiene 2 productos/)).toBeOnTheScreen();
    expect(screen.queryByText("Sí, eliminar")).toBeNull();
    expect(writes()).toHaveLength(0);
  });

  it("asks before deleting", async () => {
    const { writes } = await renderFirst();
    await press("Eliminar colección");
    expect(writes()).toHaveLength(0);
    await press("Sí, eliminar");
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(writes()[0]?.method).toBe("DELETE");
  });

  it("explains a refusal of the server for products", async () => {
    await renderFirst({
      write: () => failure(409, "CONFLICT", { id: "IN_USE" }),
    });
    await press("Eliminar colección");
    await press("Sí, eliminar");
    expect(
      await screen.findByText(/Tiene productos. Muévelos/),
    ).toBeOnTheScreen();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("explains that it no longer exists", async () => {
    await renderFirst({ write: () => failure(404, "NOT_FOUND") });
    await type("Nombre, English", "Renamed");
    await press("Guardar cambios");
    await screen.findByText("Esta colección ya no existe.");
    await press("Volver a las colecciones");
    expect(router.back).toHaveBeenCalled();
  });
});

describe("order", () => {
  it("saves every id once moved, and warns live", async () => {
    const third = testCategory("c", { theme: "PETAL" });
    const { writes } = await setup(<CollectionOrderScreen />, {
      categories: [first, second, third],
    });
    expect(button("Guardar orden")).toBeDisabled();
    expect(screen.queryByText("Dos vecinas comparten color")).toBeNull();
    await moveRow("Colección a", "down");
    expect(screen.getByText("Dos vecinas comparten color")).toBeOnTheScreen();
    await press("Guardar orden");
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(writes()[0]?.body).toEqual({ ids: [second.id, first.id, third.id] });
  });

  it("loads the new list after a conflict", async () => {
    const { state } = await setup(<CollectionOrderScreen />, {
      write: () => failure(409, "CONFLICT"),
    });
    await moveRow("Colección a", "down");
    state.categories = [first, second, testCategory("c")];
    await press("Guardar orden");
    expect(await screen.findByText("No se guardó el orden")).toBeOnTheScreen();
    expect(await screen.findByText("Colección c")).toBeOnTheScreen();
    expect(button("Guardar orden")).toBeDisabled();
    expect(router.back).not.toHaveBeenCalled();
  });
});
