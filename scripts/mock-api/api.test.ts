import { z } from "zod";

import {
  categoryListResponse,
  configResponse,
  imageListResponse,
  imageResponse,
  productListResponse,
  productPageResponse,
  productResponse,
  uploadResponse,
} from "../../src/contracts/admin-v1.ts";

import { ADMIN_ACCOUNT, OTHER_ACCOUNT, PUBLISHABLE_KEY } from "./accounts.ts";
import { categoryId, photoId, productId } from "./data/fixtures.ts";
import { createMockApi } from "./server.ts";
import type { MockApi } from "./server.ts";
import { send } from "./test-client.ts";

const tokens = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number(),
});
const failure = z.object({
  error: z.object({
    code: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

let api: MockApi;
let origin: string;
let token: string;

function parse<Result>(schema: z.ZodType<Result>, text: string): Result {
  return schema.parse(JSON.parse(text));
}

function auth(path: string, body: object, headers = {}) {
  return send(`${origin}/auth/v1${path}`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, ...headers },
    body: JSON.stringify(body),
  });
}

async function signIn({ email, password }: Account = ADMIN_ACCOUNT) {
  const response = await auth("/token?grant_type=password", {
    email,
    password,
  });

  return parse(tokens, response.text);
}

interface Account {
  email: string;
  password: string;
}

function call(path: string, method = "GET", body?: unknown, bearer = token) {
  return send(`${origin}/api/admin/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${bearer}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function expectError(
  pending: ReturnType<typeof call>,
  status: number,
  code: string,
  fields?: Record<string, string>,
) {
  const response = await pending;

  expect(response.status).toBe(status);

  const { error } = parse(failure, response.text);

  expect(error.code).toBe(code);

  if (fields) {
    expect(error.fields).toEqual(fields);
  }
}

const control = (body: object) =>
  send(`${origin}/__mock`, { method: "POST", body: JSON.stringify(body) });

/** The headers of a JPEG of that size: enough for the mock to read it. */
function jpeg(width: number, height: number): Buffer {
  const frame = Buffer.from([
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0, 0, 0, 0, 0x01, 0x01, 0x11, 0x00,
  ]);

  frame.writeUInt16BE(height, 5);
  frame.writeUInt16BE(width, 7);

  return Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]),
    frame,
    Buffer.from([0xff, 0xd9]),
  ]);
}

async function newUpload() {
  const response = await call("/uploads", "POST", {
    contentType: "image/jpeg",
  });

  expect(response.status).toBe(201);

  return parse(uploadResponse, response.text);
}

const put = (url: string, body: Buffer, headers = {}) =>
  send(url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg", ...headers },
    body,
  });

beforeEach(async () => {
  api = createMockApi();
  const { port } = await api.start(0, "127.0.0.1");

  origin = `http://127.0.0.1:${port}`;
  token = (await signIn()).access_token;
});

afterEach(() => api.stop());

describe("session", () => {
  it("answers the config with the host of the request", async () => {
    const response = await send(`${origin}/api/admin/v1/config`, {
      headers: { Host: "10.0.2.2:4000" },
    });

    expect(parse(configResponse, response.text).supabaseUrl).toBe(
      "http://10.0.2.2:4000",
    );
  });

  it("refuses a wrong password and a missing key", async () => {
    const wrong = await auth("/token?grant_type=password", {
      email: ADMIN_ACCOUNT.email,
      password: "nope",
    });

    expect(wrong.status).toBe(400);
    expect(JSON.parse(wrong.text)).toMatchObject({
      error_code: "invalid_credentials",
    });
    expect((await auth("/token", {}, { apikey: "x" })).status).toBe(401);
  });

  it("uses a refresh token once", async () => {
    const first = await signIn();
    const body = { refresh_token: first.refresh_token };
    const path = "/token?grant_type=refresh_token";

    expect((await auth(path, body)).status).toBe(200);
    expect(JSON.parse((await auth(path, body)).text)).toMatchObject({
      error_code: "refresh_token_already_used",
    });
  });

  it("signs out", async () => {
    const session = await signIn();
    const response = await auth(
      "/logout?scope=local",
      {},
      { Authorization: `Bearer ${session.access_token}` },
    );

    expect(response.status).toBe(204);
    expect(
      (
        await auth("/token?grant_type=refresh_token", {
          refresh_token: session.refresh_token,
        })
      ).status,
    ).toBe(400);
  });

  it("lets only the administrator in", async () => {
    const other = await signIn(OTHER_ACCOUNT);

    await expectError(
      call("/me", "GET", undefined, other.access_token),
      403,
      "FORBIDDEN",
    );
    await expectError(
      call("/me", "GET", undefined, "a.b.c"),
      401,
      "UNAUTHENTICATED",
    );
  });
});

describe("content", () => {
  it("creates a draft, refuses to publish it, completes and publishes", async () => {
    const created = await call("/products", "POST", {
      name: { es: "  Producto de prueba 1 " },
      categoryId: categoryId(1),
    });
    const product = parse(productResponse, created.text);
    const path = `/products/${product.id}`;

    expect(created.status).toBe(201);
    expect(product).toMatchObject({
      status: "DRAFT",
      slug: "producto-de-prueba-1-2",
      name: { es: "Producto de prueba 1", en: "" },
    });

    const list = parse(productListResponse, (await call("/products")).text);

    expect(list.products[0]?.id).toBe(product.id);
    await expectError(
      call(path, "PATCH", { status: "PUBLISHED" }),
      409,
      "NOT_PUBLISHABLE",
      {
        "name.en": "REQUIRED",
        "description.es": "REQUIRED",
        "description.en": "REQUIRED",
        image: "REQUIRED",
      },
    );

    const published = await call(path, "PATCH", {
      name: { en: "Test product" },
      description: { es: "Prueba", en: "Test" },
      price: { amount: "007.5", currency: "USD" },
      imageId: photoId(1),
      status: "PUBLISHED",
    });

    expect(parse(productResponse, published.text)).toMatchObject({
      status: "PUBLISHED",
      price: { amount: "7.50", currency: "USD" },
    });

    // An edit that would leave it incomplete saves nothing.
    await expectError(
      call(path, "PATCH", { imageId: null }),
      409,
      "NOT_PUBLISHABLE",
      { image: "REQUIRED" },
    );
    expect(
      parse(productResponse, (await call(path)).text).image,
    ).not.toBeNull();
  });

  it("validates like the website", async () => {
    await expectError(
      call("/products", "POST", { name: { es: "" }, status: "PUBLISHED" }),
      400,
      "VALIDATION_FAILED",
      { "name.es": "REQUIRED", categoryId: "REQUIRED", status: "UNKNOWN" },
    );
    await expectError(call("/products/nope"), 404, "NOT_FOUND");
    await expectError(
      call("/products", "POST", { text: "x".repeat(70_000) }),
      413,
      "TOO_LARGE",
    );
  });

  it("refuses an incomplete order", async () => {
    await expectError(
      call("/products/order", "PUT", { ids: [productId(1)] }),
      409,
      "CONFLICT",
      { ids: "INVALID" },
    );

    const ids = [3, 2, 1].map(categoryId);
    const response = await call("/categories/order", "PUT", { ids });

    expect(
      parse(categoryListResponse, response.text).categories.map(({ id }) => id),
    ).toEqual(ids);
  });

  it("pages, searches and limits the featured products", async () => {
    const page = async (query: string) =>
      parse(productPageResponse, (await call(`/products${query}`)).text);
    const first = await page("?limit=5");
    const second = await page(`?limit=5&cursor=${first.nextCursor}`);

    expect(first.products).toHaveLength(5);
    expect(second.nextCursor).toBeNull();
    expect(
      new Set([...first.products, ...second.products].map(({ id }) => id)),
    ).toEqual(new Set((await page("")).products.map(({ id }) => id)));
    expect((await page("?search=PRODUCT%203")).products[0]?.id).toBe(
      productId(3),
    );

    const create = (id: string) =>
      call("/products", "POST", {
        id,
        name: { es: "Prueba" },
        categoryId: first.products[0]?.categoryId,
      });
    const { products } = parse(
      productListResponse,
      (await call("/products/featured")).text,
    );
    const statuses: number[] = [];

    for (let number = products.length; number <= 10; number += 1) {
      const id = productId(100 + number);

      statuses.push((await create(id)).status);
      // The same one again is not another.
      if (number === products.length) await create(id);
    }

    expect(statuses.slice(0, -1).every((status) => status === 201)).toBe(true);
    expect(statuses.at(-1)).toBe(409);
  });

  it("keeps a collection with products", async () => {
    await expectError(
      call(`/categories/${categoryId(1)}`, "DELETE"),
      409,
      "CONFLICT",
      { id: "IN_USE" },
    );
    expect((await call(`/categories/${categoryId(3)}`, "DELETE")).text).toBe(
      "{}",
    );
  });

  it("answers the gallery and the settings", async () => {
    const gallery = await call("/gallery", "PUT", { imageIds: [photoId(1)] });

    expect(parse(imageListResponse, gallery.text).images).toHaveLength(1);
    expect(
      (await call("/settings", "PATCH", { contact: { email: null } })).status,
    ).toBe(200);
  });
});

describe("photos", () => {
  const alt = { es: "Foto de prueba", en: "Test photo" };

  it("uploads once and turns the file into the newest photo", async () => {
    const { uploadPath, url } = await newUpload();
    const file = jpeg(800, 1000);

    expect((await put(url, file, { Authorization: "Bearer x" })).status).toBe(
      400,
    );
    expect((await put(url, file)).status).toBe(200);
    expect((await put(url, file)).status).toBe(409);

    const created = await call("/images", "POST", { uploadPath, alt });
    const image = parse(imageResponse, created.text);

    expect(created.status).toBe(201);
    expect(image).toMatchObject({ width: 800, height: 1000 });
    expect((await send(image.url)).data).toEqual(file);
    expect(
      parse(imageListResponse, (await call("/images")).text).images[0]?.id,
    ).toBe(image.id);
    await expectError(
      call("/images", "POST", { uploadPath, alt }),
      400,
      "VALIDATION_FAILED",
      { uploadPath: "INVALID" },
    );
  });

  it("refuses a photo that is too small", async () => {
    const { uploadPath, url } = await newUpload();

    await put(url, jpeg(150, 800));
    await expectError(
      call("/images", "POST", { uploadPath, alt }),
      400,
      "VALIDATION_FAILED",
      { uploadPath: "INVALID" },
    );
  });

  it("serves the test photos", async () => {
    const { images } = parse(imageListResponse, (await call("/images")).text);
    const response = await send(images[0]?.url ?? "");

    expect(response.headers["content-type"]).toBe("image/png");
  });
});

describe("control", () => {
  it("fails, answers HTML and drops the next requests", async () => {
    await control({
      action: "fail",
      path: "/products",
      status: 503,
      code: "STORAGE_UNAVAILABLE",
    });
    await expectError(call("/products"), 503, "STORAGE_UNAVAILABLE");
    expect((await call("/products")).status).toBe(200);

    await control({ action: "html", path: "/me" });
    expect((await call("/me")).text).toContain("<html>");

    await control({ action: "drop", path: "/me" });
    await expect(call("/me")).rejects.toThrow();
    expect((await call("/me")).status).toBe(200);
  });

  it("expires access tokens and revokes refresh tokens", async () => {
    const session = await signIn();

    await control({ action: "expire-access-tokens" });
    await expectError(call("/me"), 401, "UNAUTHENTICATED");
    await control({ action: "revoke-refresh-tokens" });

    const refreshed = await auth("/token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });

    expect(JSON.parse(refreshed.text)).toMatchObject({
      error_code: "refresh_token_not_found",
    });
  });

  it("resets the data and shows no tokens", async () => {
    await call(`/categories/${categoryId(3)}`, "DELETE");
    await control({ action: "reset" });

    const state = await send(`${origin}/__mock`);

    expect(JSON.parse(state.text)).toMatchObject({ categories: 3 });
    expect(state.text).not.toContain(token);
  });
});
