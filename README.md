# EvanLilith admin app

Android app for one person to edit the content of [evanlilith-website.vercel.app](https://evanlilith-website.vercel.app) from their phone: products, photos, collections, gallery, contact and main texts.

**Status: in use.** Version 1.1.0 is installed on a real phone and works with the real website. What has not been tried is in [Pending](#pending).

## Read in this order

| File                                                   | What it answers                                  |
| ------------------------------------------------------ | ------------------------------------------------ |
| [CLAUDE.md](CLAUDE.md)                                 | How to work here: rules and good practices       |
| [docs/product.md](docs/product.md)                     | What the app does, screen by screen              |
| [docs/design.md](docs/design.md)                       | How it looks: colors, type, components, motion   |
| [docs/technical-spec.md](docs/technical-spec.md)       | Stack, structure, session, photos, build, phases |
| [docs/api.md](docs/api.md)                             | Where the API is and how to use it               |
| [src/contracts/admin-v1.ts](src/contracts/admin-v1.ts) | Exact shapes of every request and response       |

`assets/images/` has the logo and the emblem of the brand, copied from the website.

## Run it

Node 24 (`nvm use`) and pnpm.

```bash
pnpm install
cp .env.example .env.local   # address of the API
pnpm mock                    # fake API with test data, on port 4000
pnpm start                   # in another terminal
```

On a real phone, with the development build installed (`pnpm build:dev`), `pnpm phone` starts the fake API and the app behind one public tunnel, and shows a QR code. The phone can be on any network. The address is hard to guess but public while it runs: use it with test data only.

For the fake API, set `EXPO_PUBLIC_API_URL` in `.env.local` to `http://<address of this computer>:4000/api/admin/v1` (`10.0.2.2` from the emulator). The test accounts are in `scripts/mock-api/accounts.ts`.

`pnpm validate` runs every check. `/dev/components` shows all the shared components in development.

## Context

The website lives in the sibling folder `../evanlilith-website` ([public repository](https://github.com/engelEP/evanlilith-website)). It is the source of truth for the brand (`DESIGN.md`) and the API (`docs/cms-design.md`, `src/contracts/admin-v1.ts`, `src/app/api/admin/v1`).

## Release

| Change                                       | How                                                                         |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| Texts, screens, logic                        | `pnpm app:update --message "..."`. The app gets it when it is opened again  |
| Permissions, icon, native packages, Expo SDK | Raise `version` and `versionCode` in `app.config.ts`, then `pnpm build:apk` |

Both need the account that owns the project in Expo (`pnpm dlx eas-cli@latest login`). An update only reaches phones with the same `version`. If the app needs something new from the API, deploy the website first.

## Pending

- [ ] Keep a copy of the Android signing key (`eas credentials`) in a password manager. Without it, no update can be installed over the app
- [ ] Try the app closed by Android with the camera open, TalkBack, the font at 200%, and dragging to reorder on a phone
- [ ] A larger original of the emblem for the icon: the current one is 146 px
