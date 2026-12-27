import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { z } from "zod";

import { request } from "@/api/client";
import { ApiError } from "@/api/errors";
import type { ProductResponse } from "@/contracts/admin-v1";
import { ProductScreen } from "@/features/products/product-screen";
import {
  callOf,
  category,
  CATEGORY_ID,
  completeProduct,
  CREATED_ID,
  FIRST_ID,
  renderWith,
  testClient,
} from "@/features/products/test-support/render-products";
import { draftKeys, readDraft } from "@/lib/drafts";
import { productFormSchema } from "@/features/products/product-form";
import { files } from "@/test-support/fake-file-system";
import { testProduct } from "@/test-support/fixtures";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);
jest.mock("@/api/client", () => ({ request: jest.fn() }));
jest.mock("@/features/photos/photo-field", () =>
  jest.requireActual("@/features/products/test-support/photo-field-stub"),
);
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
  },
  usePreventRemove: () => () => undefined,
}));

const mockRequest = jest.mocked(request);
const writes = () =>
  mockRequest.mock.calls
    .map(([, options]) => callOf(options))
    .filter(([method]) => method !== "GET");

let featured: ProductResponse[] = [];

/** Answers reads with `list`; `write` answers the rest. */
function api(
  write: (method: string, body: unknown) => unknown,
  list: () => ProductResponse[] = () => [],
) {
  mockRequest.mockImplementation(async (_schema, options) => {
    const [method, path, body] = callOf(options);
    if (method !== "GET") return write(method, body);
    if (path === "/categories") return { categories: [category] };
    if (path === "/products/featured") return { products: featured };
    if (path === "/products") return { products: list(), nextCursor: null };
    return list()[0];
  });
}

const press = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

const created = testProduct(CREATED_ID, {
  name: { es: "Nuevo", en: "" },
  categoryId: CATEGORY_ID,
});

async function fillNew() {
  await type("Nombre, Español", "Nuevo");
  await fireEvent.press(
    screen.getByRole("radio", { name: "Colección de prueba" }),
  );
}

async function fillAll() {
  await fillNew();
  await type("Nombre, English", "New");
  await type("Descripción, Español", "Texto");
  await type("Descripción, English", "Text");
  await fireEvent.press(screen.getByText("Poner foto de prueba"));
}

beforeEach(() => {
  files.clear();
  featured = [];
  jest.clearAllMocks();
});

const newScreen = (list: ProductResponse[] = []) =>
  renderWith(testClient(list), <ProductScreen id="new" />);
const editScreen = (product: ProductResponse) => {
  // What the server has, unless the test says otherwise.
  const answer = mockRequest.getMockImplementation();
  mockRequest.mockImplementation(async (schema, options) => {
    const [method, path] = callOf(options);
    return method === "GET" && path === `/products/${product.id}`
      ? product
      : answer?.(schema, options);
  });
  return renderWith(testClient([product]), <ProductScreen id={product.id} />);
};

it("does not send an incomplete publish, and marks what is missing", async () => {
  api(() => created);
  await newScreen();
  expect(screen.getByText("Para publicar falta:")).toBeOnTheScreen();
  await press("Publicar");

  expect(writes()).toEqual([]);
  expect(screen.getByText("Revisa esto:")).toBeOnTheScreen();
  expect(screen.getByText("Falta la foto.")).toBeOnTheScreen();
  expect(
    screen.getByRole("button", { name: "Nombre en inglés" }),
  ).toBeOnTheScreen();

  await type("Nombre, English", "New");
  expect(screen.queryByRole("button", { name: "Nombre en inglés" })).toBeNull();
});

it("publishes a new product with a POST and then a PATCH", async () => {
  api((method) =>
    method === "POST" ? created : { ...created, status: "PUBLISHED" },
  );
  await newScreen();
  await fillAll();
  await press("Publicar");

  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(writes().map(([method, path]) => [method, path])).toEqual([
    ["POST", "/products"],
    ["PATCH", `/products/${CREATED_ID}`],
  ]);
  expect(writes()[1]?.[2]).toEqual({ status: "PUBLISHED" });
  expect(router.replace).toHaveBeenCalledWith({
    pathname: "/products/[id]",
    params: { id: CREATED_ID },
  });
  expect(readDraft(draftKeys.product("new"), productFormSchema)).toBeNull();

  // The screen of the new product shows the confirmation.
  await screen.unmount();
  await editScreen(completeProduct(CREATED_ID, { status: "PUBLISHED" }));
  expect(
    screen.getByText("Tarda unos segundos en verse en el sitio."),
  ).toBeOnTheScreen();
});

it("keeps one product when publishing it fails, and says it is a draft", async () => {
  api((method) => {
    if (method === "POST") return created;
    throw new ApiError("NOT_PUBLISHABLE", {
      status: 409,
      fields: { "description.en": "REQUIRED" },
    });
  });
  const view = await newScreen();
  await fillAll();
  await press("Publicar");
  await waitFor(() => expect(router.replace).toHaveBeenCalled());

  await view.unmount();
  mockRequest.mockClear();
  api(() => ({ ...created, status: "PUBLISHED" }));
  await editScreen(completeProduct(CREATED_ID));
  expect(
    screen.getByText("Se guardó como borrador, pero no se publicó"),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole("button", { name: "Descripción en inglés" }),
  ).toBeOnTheScreen();

  await press("Publicar");
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(writes()[0]?.[0]).toBe("PATCH");
});

it("sends the same id again after a lost answer", async () => {
  let answers = 0;
  api(() => {
    if (answers++ === 0) throw new ApiError("TIMEOUT");
    return created;
  });
  await newScreen();
  await fillNew();
  await press("Guardar borrador");
  expect(await screen.findByText("No se guardó")).toBeOnTheScreen();
  await press("Guardar borrador");
  await waitFor(() => expect(router.replace).toHaveBeenCalled());

  const ids = writes().map(([method, , body]) => [
    method,
    z.object({ id: z.guid() }).parse(body).id,
  ]);
  expect(ids).toHaveLength(2);
  expect(ids[0]).toEqual(ids[1]);
});

it("starts out of the home page when it is full", async () => {
  featured = Array.from({ length: 10 }, (_, index) =>
    testProduct(`${FIRST_ID.slice(0, -1)}${index}`, { featured: true }),
  );
  api(() => created);
  await newScreen(featured);
  expect(
    await screen.findByRole("switch", { name: "Destacado" }),
  ).not.toBeChecked();
});

it("explains that the home page is full, next to the switch", async () => {
  const product = completeProduct(FIRST_ID, { status: "PUBLISHED" });
  api(() => {
    throw new ApiError("CONFLICT", {
      status: 409,
      fields: { featured: "LIMIT" },
    });
  });
  await editScreen(product);
  await fireEvent.press(screen.getByRole("switch", { name: "Destacado" }));
  await press("Guardar cambios");
  expect(
    await screen.findByText(/Ya hay 10 destacados\. Quita otro/),
  ).toBeOnTheScreen();
});

it("saves once on a double press", async () => {
  let answer: (product: ProductResponse) => void = () => undefined;
  api(() => new Promise<ProductResponse>((resolve) => (answer = resolve)));
  await newScreen();
  await fillNew();
  const button = screen.getByRole("button", { name: "Guardar borrador" });
  await fireEvent.press(button);
  await fireEvent.press(button);
  expect(writes()).toHaveLength(1);
  await act(async () => answer(created));
  expect(writes()).toHaveLength(1);
});

it("sends only the difference, with the price as text", async () => {
  const product = completeProduct(FIRST_ID);
  api(() => ({ ...product, price: { amount: "12.50", currency: "USD" } }));
  await editScreen(product);

  await press("Guardar borrador");
  expect(writes()).toEqual([]);

  await type("Precio", "12,50");
  await fireEvent.press(screen.getByRole("radio", { name: "Dólares (USD)" }));
  await press("Guardar borrador");
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(writes()[0]?.[2]).toEqual({
    price: { amount: "12.50", currency: "USD" },
  });
});

it("publishes an existing product with its changes in one request", async () => {
  const product = completeProduct(FIRST_ID);
  api(() => ({ ...product, status: "PUBLISHED" }));
  await editScreen(product);
  await type("Nombre, English", "Changed");
  await press("Publicar");
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(writes()[0]?.[2]).toEqual({
    name: { en: "Changed" },
    status: "PUBLISHED",
  });
  expect(
    await screen.findByText("Tarda unos segundos en verse en el sitio."),
  ).toBeOnTheScreen();
});

it("refuses an incomplete edit of a published product", async () => {
  api(() => undefined);
  await editScreen(completeProduct(FIRST_ID, { status: "PUBLISHED" }));
  await type("Nombre, English", "");
  await press("Guardar cambios");
  expect(writes()).toEqual([]);
  expect(
    screen.getByRole("button", { name: "Nombre en inglés" }),
  ).toBeOnTheScreen();
});

it("shows a refusal of the server next to its field", async () => {
  const product = completeProduct(FIRST_ID, { status: "PUBLISHED" });
  api(() => {
    throw new ApiError("VALIDATION_FAILED", {
      status: 400,
      fields: { "name.es": "TOO_LONG" },
    });
  });
  await editScreen(product);
  await type("Nombre, Español", "Otro");
  await press("Guardar cambios");
  expect(await screen.findByText("Es muy largo. Acórtalo.")).toBeOnTheScreen();
  expect(screen.getByLabelText("Nombre, Español").props.value).toBe("Otro");
});

it("asks before archiving", async () => {
  const product = completeProduct(FIRST_ID);
  api(() => ({ ...product, status: "ARCHIVED" }));
  await editScreen(product);
  await press("Archivar");
  expect(screen.getByText("¿Archivar este producto?")).toBeOnTheScreen();
  expect(writes()).toEqual([]);

  const buttons = screen.getAllByRole("button", { name: "Archivar" });
  expect(buttons).toHaveLength(2);
  for (const confirm of buttons.slice(1)) await fireEvent.press(confirm);
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(writes()[0]?.[2]).toEqual({ status: "ARCHIVED" });
});

it("explains that a product no longer exists", async () => {
  const product = completeProduct(FIRST_ID);
  api(() => {
    throw new ApiError("NOT_FOUND", { status: 404 });
  });
  await editScreen(product);
  await type("Nombre, English", "Changed");
  await press("Guardar borrador");
  expect(
    await screen.findByText("Este producto ya no existe"),
  ).toBeOnTheScreen();
  await press("Volver a los productos");
  expect(router.dismissTo).toHaveBeenCalledWith("/");
});
