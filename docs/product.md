# Product

## Purpose

One person runs a press-on nail business and edits the website alone, from an Android phone, often right after finishing a set of nails. The app must make this take a minute: take a photo, name it, publish it.

- **One user.** No roles, no sign-up, no list of users.
- **Android only.** Keep the code portable, but do not spend time on iOS or web.
- **Two languages** in the interface, Spanish and English. Spanish is the default.
- **The content is also in two languages.** They are different things: the interface language never changes which content fields are shown.

## Out of scope

Orders, stock, cart, customers, analytics, notifications, several editors, offline publishing, sign-up, and password recovery inside the app.

## Screens

### 1. Sign in

Email and password. Logo on white. Errors are clear without saying which of the two is wrong. A valid account that is not the administrator sees that it cannot edit, and is signed out.

### 2. Products (home)

- List of the newest first, loaded as it is scrolled: photo, Spanish name, price if any, status.
- Search by name, and filter by status: all, published, draft, archived. The server does both.
- Main action: new product.
- Pull to refresh.
- Order of the home page: drag the featured products by their handle, then save.

### 3. Product

| Field       | Notes                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Photo       | Take or choose, crop to 4:5, describe in both languages                                          |
| Name        | Spanish required to save. English required to publish                                            |
| Description | Both languages required to publish                                                               |
| Price       | Optional. Amount and currency go together. Without them the website shows no price               |
| Collection  | Required                                                                                         |
| Featured    | On for a new product while there is room. The home page shows only featured products, 10 at most |
| Status      | Draft, published or archived                                                                     |

- **Save** keeps a draft with whatever is there. **Publish** needs everything complete.
- What is missing is shown before calling the API, next to each field and as a short list that takes to it.
- Leaving with unsaved changes asks first.
- After publishing: a confirmation with a link to the website. The change takes a few seconds to appear.
- Products are archived, never deleted. Archiving asks for confirmation.

### 4. Collections

List, create, edit, reorder by dragging, and delete when empty. A collection has a name and description in both languages, a color (lavender, petal, mist or outline) and one to three photos, reordered by dragging. It has no draft: everything is required. Warn, without blocking, when two neighbors share a color.

### 5. Gallery

The photos of the gallery in order. Add from the photos already uploaded or from the phone, remove, reorder by dragging, save. Between 1 and 60. The whole list is saved at once.

### 6. Site texts and contact

- Hero title, hero text and About text, in both languages.
- WhatsApp, email, Instagram, Facebook and TikTok. An empty channel is hidden from the website.
- The screen only shows the values, in one panel for each text and one for the contact. The pencil of a panel opens its editor, which saves that panel alone. A panel with a draft says so.
- Before the first save, the panels show what the website shows today.

### 7. Settings

Interface language (system, Spanish, English), link to the website, app version, sign out.

## States every screen needs

| State         | Behavior                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------- |
| Loading       | Skeleton with the shape of the content, not a full-screen spinner                            |
| Empty         | One sentence and the action that fills it                                                    |
| No connection | Show the last loaded data, marked as such. Editing works, saving waits for the user to retry |
| Error         | What happened and what to do. Never a raw code or an English server message                  |
| Saving        | The button shows progress and cannot be pressed twice                                        |
| Saved         | Short confirmation                                                                           |

**Text already typed is never lost**: not by a failed request, an expired session, a call, or Android closing the app. Unsaved forms are kept on the phone.

## Writing

- Spanish uses informal "tú", short and concrete: "Publicar", "Falta la foto", "Se guardó el borrador".
- Buttons name the action: "Publicar", not "Aceptar".
- Never invent content for the business: no sample prices, names or descriptions as if they were real.

## Done when

The owner, without help, publishes a new product with photo, texts and price from the phone, and sees it on the website.
