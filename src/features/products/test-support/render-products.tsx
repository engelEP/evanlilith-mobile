import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";

import type { RequestOptions } from "@/api/client";
import { createQueryClient } from "@/api/query-client";
import { queryKeys } from "@/api/query-keys";
import { MessageProvider } from "@/components/message-provider";
import type { CategoryResponse, ProductResponse } from "@/contracts/admin-v1";
import { TestProviders } from "@/test-support/test-providers";
import { testImage, testProduct } from "@/test-support/fixtures";

export const CATEGORY_ID = "22222222-2222-4222-8222-222222222222";
export const FIRST_ID = "11111111-1111-4111-8111-111111111111";
export const SECOND_ID = "55555555-5555-4555-8555-555555555555";
export const CREATED_ID = "66666666-6666-4666-8666-666666666666";

export const category: CategoryResponse = {
  id: CATEGORY_ID,
  slug: "test",
  name: { es: "Colección de prueba", en: "Test collection" },
  description: { es: "Texto", en: "Text" },
  theme: "LAVENDER",
  images: [testImage],
  productCount: 0,
};

/** A product with everything that publishing needs. */
export const completeProduct = (
  id: string,
  change: Partial<ProductResponse> = {},
) =>
  testProduct(id, {
    description: { es: "Texto de prueba", en: "Test text" },
    image: testImage,
    ...change,
  });

export type Call = [method: string, path: string, body: unknown];

export const callOf = ({
  method = "GET",
  path,
  body,
}: RequestOptions): Call => [method, path, body];

export function testClient(products: ProductResponse[] = []) {
  const client = createQueryClient();
  client.setQueryData(queryKeys.products.page({}), {
    pages: [{ products, nextCursor: null }],
    pageParams: [undefined],
  });
  client.setQueryData(
    queryKeys.products.featured,
    products.filter(({ featured }) => featured),
  );
  client.setQueryData(queryKeys.categories, [category]);
  return client;
}

export function renderWith(
  client: ReturnType<typeof createQueryClient>,
  element: ReactElement,
) {
  return render(element, {
    wrapper: ({ children }) => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <MessageProvider>{children}</MessageProvider>
        </QueryClientProvider>
      </TestProviders>
    ),
  });
}
