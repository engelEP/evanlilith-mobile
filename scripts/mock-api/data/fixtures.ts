/** Test data. Nothing here is content of the business. */
import { testPng } from "../png.ts";
import type { Rgb } from "../png.ts";
import type { Category, Photo, Product, State, StoredFile } from "../state.ts";

const WIDTH = 400;
const HEIGHT = 500;
const BAND: Rgb = [255, 255, 255];
const CREATED = Date.UTC(2026, 0, 1);
const MINUTE = 60_000;

const COLORS: readonly Rgb[] = [
  [176, 152, 214],
  [232, 160, 180],
  [150, 190, 200],
  [120, 140, 200],
  [200, 170, 120],
  [130, 180, 130],
  [210, 120, 110],
  [90, 90, 120],
];

/* Stable ids, so a reset or a restart keeps what the app has cached. */
function fixtureId(kind: number, number: number): string {
  return `00000000-0000-4000-8${kind}00-${String(number).padStart(12, "0")}`;
}

export const photoId = (number: number) => fixtureId(1, number);
export const categoryId = (number: number) => fixtureId(2, number);
export const productId = (number: number) => fixtureId(3, number);

function category(
  number: number,
  theme: Category["theme"],
  imageIds: string[],
): Category {
  return {
    id: categoryId(number),
    slug: `coleccion-de-prueba-${number}`,
    name: {
      es: `Colección de prueba ${number}`,
      en: `Test collection ${number}`,
    },
    description: {
      es: `Descripción de prueba de la colección ${number}`,
      en: `Test description of collection ${number}`,
    },
    theme,
    imageIds,
    position: number - 1,
  };
}

function product(
  number: number,
  changes: Pick<Product, "categoryId"> & Partial<Product>,
): Product {
  return {
    id: productId(number),
    slug: `producto-de-prueba-${number}`,
    name: { es: `Producto de prueba ${number}`, en: `Test product ${number}` },
    description: {
      es: `Descripción de prueba ${number}`,
      en: `Test description ${number}`,
    },
    price: null,
    featured: true,
    status: "PUBLISHED",
    imageId: photoId(number),
    position: number - 1,
    createdAt: CREATED + number * MINUTE,
    updatedAt: new Date(CREATED + number * MINUTE).toISOString(),
    ...changes,
  };
}

/** The first products cover each case. `extra` adds more, to try long lists. */
export function createState(extra = 0): State {
  const files = new Map<string, StoredFile>();
  const photos: Photo[] = COLORS.map((color, index) => {
    const number = index + 1;
    const path = `photos/test-${number}.png`;

    files.set(path, {
      contentType: "image/png",
      data: testPng(WIDTH, HEIGHT, color, BAND),
    });

    return {
      id: photoId(number),
      path,
      width: WIDTH,
      height: HEIGHT,
      alt: { es: `Foto de prueba ${number}`, en: `Test photo ${number}` },
      createdAt: CREATED + number * MINUTE,
    };
  });

  const first = categoryId(1);
  const second = categoryId(2);

  return {
    files,
    photos,
    uploads: new Map(),
    categories: [
      category(1, "LAVENDER", [photoId(1), photoId(2), photoId(3)]),
      category(2, "PETAL", [photoId(4), photoId(5)]),
      // Without products, so it can be deleted.
      category(3, "MIST", [photoId(6)]),
    ],
    products: [
      product(1, {
        categoryId: first,
        price: { amount: "12.50", currency: "USD" },
      }),
      product(2, {
        categoryId: first,
        price: { amount: "450.00", currency: "MXN" },
      }),
      product(3, { categoryId: second }),
      product(4, {
        categoryId: second,
        price: { amount: "10.00", currency: "USD" },
        featured: false,
      }),
      // Complete, ready to publish.
      product(5, { categoryId: first, status: "DRAFT" }),
      // Without English texts.
      product(6, {
        categoryId: first,
        status: "DRAFT",
        name: { es: "Producto de prueba 6", en: "" },
        description: { es: "", en: "" },
      }),
      // Without a photo.
      product(7, { categoryId: second, status: "DRAFT", imageId: null }),
      product(8, {
        categoryId: second,
        status: "ARCHIVED",
        price: { amount: "300.00", currency: "MXN" },
      }),
      ...Array.from({ length: extra }, (_, index) =>
        product(index + 9, {
          categoryId: index % 2 === 0 ? first : second,
          imageId: photoId((index % COLORS.length) + 1),
          featured: false,
        }),
      ),
    ],
    gallery: [photoId(2), photoId(4), photoId(6), photoId(8)],
    settings: {
      contact: {
        whatsappNumber: null,
        email: "contact@example.test",
        instagramUrl: "https://example.test/instagram",
        facebookUrl: null,
        tiktokUrl: null,
      },
      texts: {
        heroTitle: { es: "Título de prueba", en: "Test title" },
        heroText: { es: "Texto de prueba", en: "Test text" },
        aboutText: { es: "Sobre la prueba", en: "About the test" },
      },
    },
  };
}
