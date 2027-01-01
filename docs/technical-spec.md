# Technical specification

Versions checked on 2026-12-26. Install Expo packages with `expo install`, which picks the version that fits the SDK, and check this list again before starting.

## 1. Stack

| Topic       | Choice                                                      | Why                                                                  |
| ----------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| Framework   | Expo SDK 58 (React Native 0.88, React 19.3)                 | Current stable SDK                                                   |
| Language    | TypeScript, `strict`                                        | Same rules as the website. Use the version of the SDK template (6.0) |
| Navigation  | Expo Router, in `src/app`                                   | Files as routes, typed routes                                        |
| Server data | TanStack Query                                              | Cache, retries and refresh without writing them by hand              |
| Forms       | React Hook Form with the zod resolver                       | Long forms without rendering everything on each key                  |
| Validation  | zod 4                                                       | The contract of the API is written in it                             |
| Session     | `expo-secure-store`                                         | Encrypted by the Android Keystore                                    |
| Photos      | `expo-image-picker`, `expo-image-manipulator`, `expo-image` | Camera, crop and resize, and cached display                          |
| Files       | `expo-file-system`                                          | Sends the file straight from disk                                    |
| Languages   | `expo-localization` and a small typed dictionary            | Two languages do not justify a library                               |
| Animation   | `react-native-reanimated`, `react-native-svg`               | UI thread, and the orbit and nail shapes                             |
| Lists       | `FlatList`                                                  | Tens of rows. Change it only after measuring                         |
| Styles      | `StyleSheet` and typed tokens                               | No styling library                                                   |
| Tests       | Jest with `jest-expo`, React Native Testing Library         | What Expo documents                                                  |
| Lint        | `eslint-config-expo`, Prettier                              |                                                                      |
| Builds      | EAS Build                                                   | APK without installing Android Studio                                |

Not used, on purpose: the Supabase SDK, Redux or similar, AsyncStorage for anything private, NativeWind, UI kits, analytics, and notifications.

Reordering uses [react-native-sortables](https://github.com/MatiPl01/react-native-sortables), on top of Gesture Handler and Reanimated. It has no native code, so it reaches the installed app as an update. Only `components/sortable-rows.tsx` and `components/drag-handle.tsx` use it. Its rows are all mounted: it is for short lists, such as the gallery (60 at most).

## 2. The project

Created from the Expo SDK 58 template, without its example screens, web and iOS.

- ESLint stays on 9.x: the React plugin of `eslint-config-expo` does not run on 10.
- The React Compiler is off. React Hook Form reads mutable state, and nothing has been measured that needs it.
- `react-native-keyboard-controller` keeps the fields above the keyboard.
- The cache of TanStack Query is saved to a file, so the app opens with its last data.
- Useful skills from the website's collection: `animate-expo` ([Emil Kowalski](https://github.com/emilkowalski/skills)) for motion, and Impeccable for reviewing the interface on Android. Read third-party skills before installing them.

## 3. Structure

```text
src/
  app/                     routes only: compose features, no logic
    _layout.tsx            providers and fonts
    sign-in.tsx
    (admin)/               behind the session
      _layout.tsx          stack
      (tabs)/              index (products), collections, gallery, site, settings
      products/            [id] (also `new`), order
      collections/         [id] (also `new`), order
  features/                screens, forms and rules of each area
    session/ photos/       base: the others may use them
    products/ collections/ gallery/ site/ settings/
  components/              shared interface: button, field, status, sheet...
  hooks/                   shared hooks, such as the draft of a form
  contracts/admin-v1.ts    copied from the website, never edited
  api/                     HTTP client, errors, session tokens, query keys and
                           one file of hooks per resource
  i18n/                    provider, and messages/ with one file per area
  theme/                   tokens and fonts
  constants/               shared identifiers
  config/env.ts            the only reader of process.env
  lib/                     pure helpers and storage of the phone
  test-support/            fakes and fixtures, only for tests
scripts/mock-api/          fake API for development, never in the app
```

Direction: `app` → `features` → `components` → `hooks`, `i18n`, `theme`, `lib`. `api` depends on `contracts`, `config` and `lib`. A feature does not import another one, except `session` and `photos`; what two need moves down.

Create each folder when it has a first file.

## 4. API client

One function makes every request: `request(schema, { method, path, body })`.

1. Adds the address, the token and the headers.
2. Has a time limit (15 s; 60 s for `POST /images`).
3. On `401`, refreshes the session once and repeats.
4. Reads JSON safely: an HTML answer becomes a known error.
5. Validates the answer with the schema of the contract.
6. Throws `ApiError` with `status`, `code` and `fields`. No screen reads a raw response.

Query keys and cache times live in one file. After a write, update the cached item with the answer and invalidate the lists that show it. A change to a photo's alt text invalidates products, collections, gallery and photos.

## 5. Session

States: `loading`, `signedOut`, `signedIn`. The routes in `(admin)` render only when signed in.

- Access token in memory. Refresh token in SecureStore, with one key defined in `constants/`.
- One shared promise for refreshing, as described in [api.md](api.md#2-session).
- Opening the app with a stored token refreshes it. Without connection, the app opens with the data it has and tries again.
- A session that expires keeps the cache and the drafts. An account that is not the administrator loses the cache and keeps the drafts.
- Sign out: tell Supabase, then delete the token, the cache and the drafts, even if the request fails.

## 6. Forms and drafts

- The schemas of the contract are the base for validation. Do not write the limits again.
- The publish rule is the API's. The app shows the same missing fields before sending, but `409 NOT_PUBLISHABLE` has the last word.
- Unsaved forms are written to a file of the app a moment after typing, by product id, and deleted when saved. They hold texts and local photo addresses, never tokens.
- Compare with the loaded values and send only the difference.

## 7. Photos

1. Ask for the camera permission when the button is pressed, never at start. If it is refused, offer the library.
2. Pick with `mediaTypes: ["images"]`, without asking for EXIF.
3. Crop to 4:5 and resize to at most 1600 px on the long side with the object API of `expo-image-manipulator`, and save as JPEG, quality 0.85. Saving again also removes the location from the file.
4. Upload as described in [api.md](api.md#4-photos), with progress, and with the option to retry **from the step that failed**.
5. Delete the temporary files afterwards.

Android can close the app while the camera is open. Recover the photo with `ImagePicker.getPendingResultAsync()` on start.

Configure `expo-image-picker` without the microphone permission: the app does not record video.

## 8. Languages

- Each file of `src/i18n/messages/` holds one area in both languages. The Spanish texts define the shape and the English ones must satisfy it, so a missing text does not compile. Texts with values use `{placeholder}`.
- Choice: system, Spanish or English. "System" uses English when the phone is in English and Spanish otherwise. The choice is stored on the phone.
- Declare both languages in the `expo-localization` plugin, so that Android offers them in its own settings.
- Dates and prices use `Intl` with the language of the interface. A price is formatted only to show it.
- Every error code of the contract has a text in both languages. A type should make a missing one fail.

## 9. Configuration and secrets

| Variable              | Value                                                | Where                                 |
| --------------------- | ---------------------------------------------------- | ------------------------------------- |
| `EXPO_PUBLIC_API_URL` | `https://evanlilith-website.vercel.app/api/admin/v1` | `.env.local` and the EAS environments |

It is the only one. **Whatever starts with `EXPO_PUBLIC_` is readable inside the APK**, and so is anything else in the code. The app never contains the Supabase secret key, a database address, `ADMIN_USER_ID` or a password.

- `src/config/env.ts` validates it on start: `https`, or `http` in development builds.
- The Android signing key is managed by EAS. **Download a copy and keep it in a password manager.** Without it, an update cannot be installed over the app.
- `google-services.json`, `credentials.json`, `*.jks`, `*.keystore` and `.env*` are in `.gitignore`.
- Never log tokens, headers, full requests or the photo address.

## 10. Build and install

`app.config.ts`:

| Setting     | Value                                                                    |
| ----------- | ------------------------------------------------------------------------ |
| Name        | EvanLilith Admin                                                         |
| Android id  | To decide, for example `com.evanlilith.admin`. **Permanent**             |
| Orientation | Portrait                                                                 |
| Theme       | Light                                                                    |
| Icon        | From `assets/images/emblem.png`. It is 146 px: ask for a larger original |
| Permissions | Camera only. Block the microphone                                        |

Profiles in `eas.json`:

| Profile       | For                                                                           |
| ------------- | ----------------------------------------------------------------------------- |
| `development` | Development build, for working on the app                                     |
| `production`  | `distribution: "internal"` and `buildType: "apk"`, for the phone of the owner |

The owner opens the link of the build, allows the installation and installs the APK. The Play Store is not needed. A newer build with the same signing key installs over the previous one and keeps the session.

**Updates.** `pnpm app:update --message "..."` sends the JavaScript and images to the installed apps (`expo-updates`, channel `production`). The app looks for one when it opens, and waits up to 5 s for it. An update only reaches apps with the same `version`. Anything native (permissions, icon, a package with native code, the Expo SDK) needs a new `version`, a higher `versionCode` and a new APK.

## 11. Phases

Phases 1 to 5 are done, and the app is installed on a phone with the real API. The rest of phase 6 is in the "Pending" list of the README.

| #   | Delivers                                                     | Needs the real API | Done when                                                                   |
| --- | ------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------- |
| 1   | Project, tokens, fonts, languages, shared components, checks | No                 | A screen with every component in both languages, at 100% and 200% font size |
| 2   | API client, session logic and products against test data     | No                 | Tests cover refresh, errors and invalid answers                             |
| 3   | Sign in, list, edit, publish and reorder products            | Yes, `dev`         | A change made on a phone appears on the site                                |
| 4   | Photos                                                       | Yes, `dev`         | A camera photo reaches the site, also after a failed upload                 |
| 5   | Collections, gallery, texts and contact                      | Yes, `dev`         | All the content can be edited                                               |
| 6   | Review on the owner's phone, production build, delivery      | Yes, `prod`        | The owner publishes a product alone                                         |

## 12. Tests

- **Units:** API client (time out, HTML answer, invalid answer, `401` then success, `401` twice), one refresh for several requests, difference of a form, error texts in both languages, environment.
- **Components:** product form (missing fields, errors of the server next to their field, no double save), status, two-language field.
- **By hand, on a real phone, each phase:** airplane mode while saving, app closed by Android with the camera open, expired session with a half-written form, large font, TalkBack, a slow network.

## 13. Open questions

1. Android id.
2. Model and Android version of the owner's phone. SDK 58 needs Android 7 or later.
3. Currency: decided, USD and MXN.
4. A larger original of the emblem, for the icon.
