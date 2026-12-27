import type {
  ConfigResponse,
  ImageResponse,
  ProductResponse,
} from "@/contracts/admin-v1";

export const config: ConfigResponse = {
  supabaseUrl: "https://supabase.test",
  supabasePublishableKey: "test-publishable-key",
};

export const testImage: ImageResponse = {
  id: "33333333-3333-4333-8333-333333333333",
  url: "https://photos.test/1.jpg",
  thumbnailUrl: "https://photos.test/1-small.jpg",
  width: 800,
  height: 1000,
  alt: { es: "Foto de prueba", en: "Test photo" },
};

export function testProduct(
  id: string,
  change: Partial<ProductResponse> = {},
): ProductResponse {
  return {
    id,
    slug: "test",
    name: { es: "Prueba", en: "Test" },
    description: { es: "", en: "" },
    price: null,
    featured: false,
    status: "DRAFT",
    categoryId: "22222222-2222-4222-8222-222222222222",
    image: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...change,
  };
}
