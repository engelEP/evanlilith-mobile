import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { request } from "@/api/client";
import { ApiError } from "@/api/errors";
import { ProductOrderScreen } from "@/features/products/product-order-screen";
import {
  callOf,
  FIRST_ID,
  renderWith,
  SECOND_ID,
  testClient,
} from "@/features/products/test-support/render-products";
import { testProduct } from "@/test-support/fixtures";
import { moveRow } from "@/test-support/drag-handle";

jest.mock("@/api/client", () => ({ request: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { back: jest.fn() },
  usePreventRemove: () => () => undefined,
}));

const first = testProduct(FIRST_ID, {
  name: { es: "Uno", en: "" },
  featured: true,
});
const second = testProduct(SECOND_ID, {
  name: { es: "Dos", en: "" },
  featured: true,
});
const list = [first, second];
const mockRequest = jest.mocked(request);
const puts = () =>
  mockRequest.mock.calls
    .map(([, options]) => callOf(options))
    .filter(([method]) => method === "PUT");

const press = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const saveButton = () => screen.getByRole("button", { name: "Guardar orden" });

beforeEach(() => jest.clearAllMocks());

it("saves the ids of the featured products, only after a change", async () => {
  mockRequest.mockResolvedValue({ products: [second, first] });
  await renderWith(testClient(list), <ProductOrderScreen />);
  expect(saveButton()).toBeDisabled();
  await moveRow("Uno", "down");
  await press("Guardar orden");
  await waitFor(() => expect(router.back).toHaveBeenCalled());
  expect(puts()).toEqual([
    ["PUT", "/products/order", { ids: [SECOND_ID, FIRST_ID] }],
  ]);
});

it("explains a conflict and loads the new list", async () => {
  const third = testProduct("77777777-7777-4777-8777-777777777777", {
    name: { es: "Tres", en: "" },
    featured: true,
  });
  mockRequest.mockImplementation(async (_schema, options) => {
    if (options.method === "PUT") {
      throw new ApiError("CONFLICT", { status: 409 });
    }
    return { products: [...list, third] };
  });
  await renderWith(testClient(list), <ProductOrderScreen />);
  await moveRow("Uno", "down");
  await press("Guardar orden");
  expect(await screen.findByText("La lista cambió")).toBeOnTheScreen();
  expect(await screen.findByText("Tres")).toBeOnTheScreen();
  expect(saveButton()).toBeDisabled();
  expect(router.back).not.toHaveBeenCalled();
});
