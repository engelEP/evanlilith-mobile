# EvanLilith admin app: project guide

Android app, made with Expo and React Native, for one person to edit the content of the EvanLilith website. Start with [README.md](README.md): it says what exists and what to read.

- What: [docs/product.md](docs/product.md)
- Look: [docs/design.md](docs/design.md)
- How: [docs/technical-spec.md](docs/technical-spec.md)
- API: [docs/api.md](docs/api.md)

If code and documents disagree, stop and fix one of them. Update the documents in the same change.

## Language

- Code, identifiers, comments, commits and documentation are written in **English**.
- The interface is in **Spanish and English**, Spanish by default. No visible or accessible text is written in a component: it goes in `src/i18n/messages/`, one file per area, with both languages side by side.
- Do not mix up the language of the interface with the two languages of the content.

## Before starting a task

- Check the current Expo documentation for the SDK in `package.json`. APIs change between versions: do not write them from memory.
- Add packages with `pnpm expo install <package>`, and run `pnpm expo-doctor` after changing dependencies.
- Look for an existing component, hook or helper before writing one.

## Commands

```bash
pnpm start          # development server
pnpm android        # open on a device or emulator
pnpm lint           # ESLint, no warnings
pnpm format         # Prettier
pnpm typecheck      # tsc --noEmit
pnpm test           # Jest
pnpm mock           # fake API with test data, on this computer
pnpm phone          # that fake API and the app, on a real phone through a tunnel
pnpm build:dev      # development build, on the servers of Expo
pnpm build:apk      # APK for the phone of the owner
pnpm app:update      # send a fix to the installed app, without a new APK
pnpm validate       # format check, lint, typecheck, tests and expo-doctor
```

`pnpm validate` must pass before a change is done.

## Architecture

- `src/app/` has routes only. They compose features and hold no logic, requests or styles worth reusing.
- Each feature owns its screens, forms and rules. Features do not import each other: what two need moves down. The only exceptions are `features/session` and `features/photos`, which the others may use and which use no other feature.
- `src/api/` is the only code that talks to the network. It has one file per resource, with its query and mutation hooks. A screen never builds a request, a query key or a cache update.
- **The app is the visual side of the API.** Searching, filtering, paging, counting, limits and small photos are the work of the server. A list that can grow is loaded in pages (`src/api/pages.ts`), never whole.
- `src/lib/` has pure helpers and the storage of the phone. `src/hooks/` has hooks that know nothing about a feature.
- `src/contracts/admin-v1.ts` is a copy from the website. **Never edit it here.**
- Create folders, abstractions and options when something uses them, not before.

## Reuse

- Logic used twice becomes a hook or a pure function. Markup used twice becomes a component.
- Shared components take what they show through props. They do not fetch, navigate or know about products.
- One implementation of each: HTTP client, session refresh, form field, button, two-language field, photo upload, order screen.
- Prefer composition (`children`, small parts) to components with many boolean props.
- Do not merge two things that only look alike today.

## TypeScript

- `strict`. No `any`, `@ts-ignore`, non-null assertions, or casts that silence the compiler.
- **No magic strings or numbers** for shared values: routes, query keys, storage keys, statuses, error codes, limits, durations, sizes and colors come from `contracts/`, `constants/` or `theme/`. Derive the types from them. One-off values do not need a constant.
- Validate with zod everything that comes from outside: API, Supabase, stored files and route parameters.
- Type props and exported functions. Import through `@/`, with `import type` for types.

## React Native

- Function components and hooks. An effect is for synchronizing with something outside React, not for computing values from props or state.
- Every effect cleans up its listeners, timers and requests.
- Server data lives in TanStack Query. Do not copy it into state, except as the starting values of a form.
- `FlatList` for lists, with stable keys: never the index. Short lists that are reordered use `components/order-list.tsx`.
- `Pressable` for anything pressable. Text always inside `Text`.
- Styles with `StyleSheet.create` and tokens from `theme/`. No color, font or shared size written in a component.
- Respect the safe areas, the Android back button and the keyboard. Nothing may be covered by it.
- Show photos with `expo-image`, with their proportions, so nothing jumps.
- Animate transform and opacity with Reanimated. Respect reduced motion.
- Optimize after measuring on a real phone, in a release build. Do not add `memo` or `useCallback` by default.

## Never lose the user's work

- A failed request, an expired session or a closed app must not delete what was typed.
- Disable a button while its request runs. Do not repeat a `POST` automatically.
- Show errors next to what caused them, in the user's language, with what to do next. Never show a server message or a code.
- Confirm only what is hard to undo.

## Secrets and private data

- **Everything inside the APK can be extracted.** No secret goes in the code, the assets, `app.config.ts` or an environment variable of the app.
- `EXPO_PUBLIC_*` variables are public by design. Only `src/config/env.ts` reads them.
- The app only knows the address of the API. The Supabase address and publishable key come from `GET /config`.
- The Supabase **secret** key, database addresses and `ADMIN_USER_ID` never belong here.
- The refresh token goes in `expo-secure-store`. The access token stays in memory. The password is never stored.
- Never log tokens, passwords, headers or one-time photo addresses, also not in development or in error reports.
- Send the session token only to the API and to Supabase sign out. Never to the photo upload address.
- HTTPS only, except for a local server in development builds.
- Ask only for the permissions in use, when they are needed.
- Never commit `.env*` (except `.env.example`), `*.jks`, `*.keystore`, `credentials.json` or `google-services.json`. If a secret is committed, replace it: deleting it from the history is not enough.

## Accessibility

- Touch targets of at least 48 dp. Role, name and state in every control.
- Never color alone. Check contrast with [docs/design.md](docs/design.md).
- Test with TalkBack and with the font at 200%.

## Tests

- Test behavior and rules: client, session, forms, texts in both languages. Do not test styles or take snapshots of whole screens.
- Find elements by role and text, as a person would.
- Every fixed bug gets a test that fails without the fix.
- Use test data or the `dev` project. **Never write to production** from a test or while developing.

## Git

- The repository is **private**.
- Never commit to `main`: branch from an updated `main` with `feat/`, `fix/`, `chore/`, `docs/` or `refactor/`. A stack of dependent branches is fine.
- Conventional Commits, in English, one logical change each.
- Run `pnpm validate` and read the diff before committing. Commit, push and open pull requests only when asked.

## Business content

Never invent prices, names, descriptions, phone numbers or profiles for the business. Test data must look like test data.
