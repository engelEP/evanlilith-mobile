import type { CategoryResponse, ImageResponse } from "@/contracts/admin-v1";
import { testImage } from "@/test-support/fixtures";

/** Test data of this feature. */
export const otherImage: ImageResponse = {
  ...testImage,
  id: "44444444-4444-4444-8444-444444444444",
};

export function testCategory(
  letter: "a" | "b" | "c",
  change: Partial<CategoryResponse> = {},
): CategoryResponse {
  return {
    id: `${letter.repeat(8)}-1111-4111-8111-111111111111`,
    slug: letter,
    name: { es: `Colección ${letter}`, en: `Collection ${letter}` },
    description: { es: "Texto de prueba", en: "Test text" },
    theme: "LAVENDER",
    images: [testImage],
    productCount: 0,
    ...change,
  };
}
