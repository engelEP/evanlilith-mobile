import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type * as React from "react";

import { request } from "@/api/client";
import { ApiError } from "@/api/errors";
import { createQueryClient } from "@/api/query-client";
import { emptyValues } from "@/features/products/product-form";
import { ProductListScreen } from "@/features/products/product-list-screen";
import {
  FIRST_ID,
  renderWith,
  SECOND_ID,
  testClient,
} from "@/features/products/test-support/render-products";
import { draftKeys, saveDraft } from "@/lib/drafts";
import { files } from "@/test-support/fake-file-system";
import { testProduct } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);
jest.mock("@/api/client", () => ({ request: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>("react").useEffect(effect, [effect]),
}));

const list = [
  testProduct(FIRST_ID, {
    name: { es: "Prueba uno", en: "" },
    price: { amount: "12.50", currency: "USD" },
    status: "PUBLISHED",
    featured: true,
  }),
  testProduct(SECOND_ID, { name: { es: "", en: "Test two" } }),
];

/** The server filters and searches: here, only as much as the tests need. */
beforeEach(() => {
  files.clear();
  jest
    .mocked(request)
    .mockReset()
    .mockImplementation(async (_schema, { query = {} }) => ({
      products: list.filter(
        (product) =>
          (!query.status || product.status === query.status) &&
          (!query.search || product.name.es.includes(query.search)),
      ),
      nextCursor: null,
    }));
});

it("shows name, price, status and what the website hides", async () => {
  await renderWith(testClient(list), <ProductListScreen />);
  expect(
    screen.getByRole("button", { name: /^Prueba uno, .*12,50.*, Publicado$/ }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole("button", {
      name: "Sin nombre en español, Borrador, No destacado: solo en el catálogo",
    }),
  ).toBeOnTheScreen();
});

it("filters by status, with its own empty text", async () => {
  await renderWith(testClient(list), <ProductListScreen />);
  await fireEvent.press(screen.getByRole("radio", { name: "Borradores" }));
  await waitFor(() => expect(screen.queryByText("Prueba uno")).toBeNull());
  expect(screen.getByText("Sin nombre en español")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("radio", { name: "Archivados" }));
  expect(
    await screen.findByText("No hay productos archivados."),
  ).toBeOnTheScreen();
});

it("searches in the server once the typing pauses", async () => {
  await renderWith(testClient(list), <ProductListScreen />);
  const input = screen.getByLabelText("Buscar por nombre");
  await fireEvent.changeText(input, "un");
  await fireEvent.changeText(input, " uno ");
  expect(screen.getByText("Sin nombre en español")).toBeOnTheScreen();
  await waitFor(() =>
    expect(screen.queryByText("Sin nombre en español")).toBeNull(),
  );
  expect(screen.getByText("Prueba uno")).toBeOnTheScreen();

  const searches = jest
    .mocked(request)
    .mock.calls.flatMap(([, { query }]) => query?.search ?? []);
  expect(searches).toEqual(["uno"]);

  await fireEvent.changeText(input, "luna");
  expect(
    await screen.findByText("Ningún producto coincide con «luna»."),
  ).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole("button", { name: "Borrar la búsqueda" }),
  );
  expect(await screen.findByText("Prueba uno")).toBeOnTheScreen();
});

it("opens a new product, and offers the unsaved one", async () => {
  saveDraft(draftKeys.product("new"), {
    ...emptyValues,
    name: { es: "A medias", en: "" },
  });
  await renderWith(testClient(list), <ProductListScreen />);
  expect(screen.getByText("Sin guardar: A medias")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
  await fireEvent.press(screen.getByRole("button", { name: "Nuevo producto" }));
  expect(router.push).toHaveBeenCalledTimes(2);
  expect(router.push).toHaveBeenLastCalledWith({
    pathname: "/products/[id]",
    params: { id: "new" },
  });
});

it("loads the next page at the end of the list, and offers to retry", async () => {
  let works = false;
  jest.mocked(request).mockImplementation(async (_schema, { query = {} }) => {
    if (!query.cursor) return { products: [list[0]], nextCursor: FIRST_ID };
    if (!works) throw new ApiError("NOT_FOUND", { status: 404 });
    return { products: [list[1]], nextCursor: null };
  });
  await renderWith(createQueryClient(), <ProductListScreen />);
  await screen.findByText("Prueba uno");
  await fireEvent(screen.getByText("Prueba uno"), "endReached");

  works = true;
  await fireEvent.press(
    await screen.findByRole("button", {
      name: "No se pudo cargar. Reintentar",
    }),
  );
  expect(await screen.findByText("Sin nombre en español")).toBeOnTheScreen();
  expect(screen.getByText("Prueba uno")).toBeOnTheScreen();
});
