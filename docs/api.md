# Using the API

The API is part of the website. The app talks to three places:

| What        | Where                                                                  |
| ----------- | ---------------------------------------------------------------------- |
| Content     | `https://evanlilith-website.vercel.app/api/admin/v1`                   |
| Sign in     | Supabase Auth, at the address that `GET /config` returns               |
| Photo files | Supabase Storage, at the one-time address that `POST /uploads` returns |

Only the first address is written in the app, as `EXPO_PUBLIC_API_URL`. The rest is asked for, so changing the Supabase project does not need a new version of the app.

The exact shapes are in [src/contracts/admin-v1.ts](../src/contracts/admin-v1.ts), a copy of the same file in the website. Never edit it here: change it in the website and copy it again.

## 1. Start

```http
GET /config
```

```json
{
  "supabaseUrl": "https://<ref>.supabase.co",
  "supabasePublishableKey": "sb_publishable_…"
}
```

It is the only endpoint without a session. Both values are public. Keep the last answer on the phone and refresh it when the app opens.

## 2. Session

Supabase Auth over HTTP, without its SDK. Every call needs the header `apikey: <supabasePublishableKey>`.

| Step     | Request                                                                                      | Body                      |
| -------- | -------------------------------------------------------------------------------------------- | ------------------------- |
| Sign in  | `POST {supabaseUrl}/auth/v1/token?grant_type=password`                                       | `{ "email", "password" }` |
| Refresh  | `POST {supabaseUrl}/auth/v1/token?grant_type=refresh_token`                                  | `{ "refresh_token" }`     |
| Sign out | `POST {supabaseUrl}/auth/v1/logout?scope=local`, with `Authorization: Bearer <access token>` | none                      |

Sign in and refresh return `access_token`, `refresh_token`, `expires_in` (seconds) and more fields that the app ignores. Validate the answer with zod, like any other.

Errors carry an `error_code`. The ones that matter: `invalid_credentials` when signing in; `refresh_token_not_found`, `refresh_token_already_used`, `session_expired`, `session_not_found`, `user_not_found` and `user_banned` mean that the user has to sign in again; `over_request_rate_limit` means waiting.

Rules:

- The **access token** stays in memory. The **refresh token** goes in `expo-secure-store`, and nowhere else.
- A refresh token works once. Run **one refresh at a time**: requests that arrive meanwhile wait for the same promise. Save the new token before using the new session.
- Refresh a little before it expires, and once more after a `401`. If that fails too, go to sign in and keep the unsaved forms.
- A network failure while refreshing is not a sign out. Only a refusal from the server is.
- After signing in, call `GET /me`. A `403` means that the account is not the administrator: sign out and say so.
- Never store the password.

## 3. Requests

```http
Authorization: Bearer <access token>
Content-Type: application/json
```

- JSON only, up to 64 KB. Unknown fields are refused.
- Ids are UUIDs. An id that is not valid, or does not exist, answers `404`.
- Validate every answer with the schema of the contract. An answer that does not fit is an error, not data. While the API is not deployed, its address answers with an HTML page.

### Endpoints

| Method and path                                | Input            | Output                                               |
| ---------------------------------------------- | ---------------- | ---------------------------------------------------- |
| `GET /me`                                      |                  | `meResponse`                                         |
| `GET /products?status=&search=&cursor=&limit=` | `productFilter`  | `productPageResponse`, newest first                  |
| `GET /products/featured`                       |                  | `productListResponse`, in the order of the home page |
| `POST /products`                               | `productCreate`  | `201`, `productResponse`                             |
| `GET /products/:id`                            |                  | `productResponse`                                    |
| `PATCH /products/:id`                          | `productUpdate`  | `productResponse`                                    |
| `PUT /products/order`                          | `productOrder`   | `productListResponse`                                |
| `GET /categories`                              |                  | `categoryListResponse`, in order                     |
| `POST /categories`                             | `categoryCreate` | `201`, `categoryResponse`                            |
| `PATCH /categories/:id`                        | `categoryUpdate` | `categoryResponse`                                   |
| `DELETE /categories/:id`                       |                  | `{}`                                                 |
| `PUT /categories/order`                        | `categoryOrder`  | `categoryListResponse`                               |
| `GET /gallery`                                 |                  | `imageListResponse`, in order                        |
| `PUT /gallery`                                 | `galleryUpdate`  | `imageListResponse`                                  |
| `GET /images?cursor=&limit=`                   | `imageFilter`    | `imagePageResponse`, newest first                    |
| `POST /uploads`                                | `uploadCreate`   | `201`, `uploadResponse`                              |
| `POST /images`                                 | `imageCreate`    | `201`, `imageResponse`                               |
| `PATCH /images/:id`                            | `imageUpdate`    | `imageResponse`                                      |
| `GET /settings`                                |                  | `settingsResponse`                                   |
| `PATCH /settings`                              | `settingsUpdate` | `settingsResponse`                                   |

### Behavior worth knowing

- **PATCH sends only what changed.** `name` and `description` of a product can carry one language: `{ "name": { "en": "Full moon" } }`. The texts of a collection, of a photo and of the settings always carry both.
- `null` removes: `price`, `imageId`, or a contact channel. Leaving a field out keeps it.
- **A new product is always a draft** and goes to the end. Publish it afterwards with `{ "status": "PUBLISHED" }`.
- Publishing needs the name and description in both languages, and a photo with its alt text. If something is missing, or if an edit would leave a published product incomplete, the answer is `409 NOT_PUBLISHABLE` with the fields, and **nothing is saved**.
- **Price** is text: `{ "amount": "12.50", "currency": "USD" }`. Never convert it to a number to store or send it. Currencies: `USD`, `MXN`.
- **Lists of products and photos come in pages** of 30. Send `nextCursor` back as `cursor`; `null` means the end. The server searches (every word, in both names, without accents) and filters. The app never loads everything to do it on the phone.
- **At most `FEATURED_MAX` (10) products are featured**, counting drafts and not archived ones. One too many answers `409 CONFLICT` with `fields.featured = "LIMIT"`. Only the featured ones have an order.
- **The app chooses the `id` of a new product or collection** and keeps it with the draft. The same `POST` sent again updates that item, so repeating it after a lost answer never makes two.
- Use `thumbnailUrl` in lists and `url` where the photo is large. `productCount` says how many products a collection has.
- **Orders carry every id**: of the featured products, or of the collections. `409 CONFLICT` means that the list is old: load it again.
- A photo has its own alt text. Editing it changes every place that shows that photo.
- A collection with products cannot be deleted: `409` with `fields.id = "IN_USE"`.
- The website updates by itself within a few seconds of a change.

## 4. Photos

```text
choose → crop 4:5 → resize → JPEG → POST /uploads → PUT file → POST /images → use the id
```

1. `POST /uploads` with `{ "contentType": "image/jpeg" }` returns `uploadPath` and `url`.
2. `PUT <url>` with the file as the body and `Content-Type: image/jpeg`. **Do not send the session token there.** The address works once.
3. `POST /images` with `{ "uploadPath", "alt": { "es", "en" } }`. The server checks the file, draws it again and returns the photo with its `id`.
4. Use the `id` in `imageId` or `imageIds`.

Limits: JPEG or WebP, 5 MB, at least 200 px per side. If step 3 answers `400` with `fields.uploadPath`, the file is not usable and has been deleted: start again from step 1.

## 5. Errors

```json
{
  "error": {
    "code": "NOT_PUBLISHABLE",
    "message": "…",
    "fields": { "name.en": "REQUIRED" }
  }
}
```

`message` is for developers and in English. The app translates `code` and the codes in `fields`; it never shows `message`.

| Status          | Code                                                  | What the app does                                |
| --------------- | ----------------------------------------------------- | ------------------------------------------------ |
| 400             | `VALIDATION_FAILED`                                   | Mark the fields                                  |
| 400 / 413 / 415 | `INVALID_JSON`, `TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` | A bug in the app: generic error                  |
| 401             | `UNAUTHENTICATED`                                     | Refresh once, then sign in                       |
| 403             | `FORBIDDEN`                                           | Sign out and explain                             |
| 404             | `NOT_FOUND`                                           | Say that it no longer exists and reload the list |
| 409             | `NOT_PUBLISHABLE`                                     | Mark what is missing                             |
| 409             | `CONFLICT`                                            | Reload, or explain that the collection is in use |
| 500             | `UNEXPECTED`                                          | Offer to retry                                   |
| 503             | `CMS_DISABLED`                                        | The website is not set up yet                    |
| 503             | `AUTH_UNAVAILABLE`, `STORAGE_UNAVAILABLE`             | Try again later. The form is kept                |

Field codes: `REQUIRED`, `INVALID`, `TOO_LONG`, `UNKNOWN`, `IN_USE`, `LIMIT`. Paths use dots: `name.en`, `price.amount`, `image.alt.es`, `imageIds`.

Retry by itself only reads (`GET`). A failed write waits for the user.

## 6. Test without production

Never develop against production data. Two ways:

1. **The fake API of this project.** `pnpm mock` starts the content API, sign in and photo storage on port 4000, with test data in memory. `--extra-products 992` tries a long catalog. The test accounts are in `scripts/mock-api/accounts.ts`. Set `EXPO_PUBLIC_API_URL` to `http://10.0.2.2:4000/api/admin/v1` for the emulator, or to the address of the computer for a phone. `POST /__mock` causes failures on demand: latency, errors, HTML answers, dropped connections and ended sessions (see `scripts/mock-api/control.ts`).
2. **The website on your computer**, with the `dev` Supabase project. Follow "Set up Supabase" in its README, then run `pnpm dev` there. From the Android emulator the address is `http://10.0.2.2:3000/api/admin/v1`; from a phone, the address of the computer in the local network. Plain HTTP is for development builds only.

The preview deployments of the website on Vercel ask for a Vercel login, so the app cannot use them.
