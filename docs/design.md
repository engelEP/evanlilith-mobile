# Design

The app belongs to the same brand as the website and must feel like it. Source of truth: `../evanlilith-website/DESIGN.md` and `src/app/globals.css`. If they change, this file follows.

## Idea

The logo is a glossy sticker: lavender letters, thick ink outline, an orbit and a few sparkles. The website uses that language large at its opening and closing, and stays quiet around the photos.

An admin app is a tool, so it uses the sticker language in small doses: sign in, empty states and the "published" confirmation. Everywhere else: white ground, clear type, and the photos of the nails as the only detail.

## Colors

Light theme only, like the website.

| Token       | Value     | Use                                                        |
| ----------- | --------- | ---------------------------------------------------------- |
| `ink`       | `#120C18` | Text, main button, outlines                                |
| `white`     | `#FFFFFF` | Background, cards                                          |
| `lavender`  | `#E6BCF8` | Brand: sign in, header of the empty states, selected items |
| `violet`    | `#7A3D9C` | Links, focus, selected icons                               |
| `mist`      | `#F8EEFC` | Secondary ground, inputs, skeletons                        |
| `petal`     | `#F7DBE0` | Accent ground                                              |
| `mauveGray` | `#65586D` | Secondary text                                             |
| `border`    | `#EADCF1` | Thin borders and dividers                                  |

Contrast rules, already measured on the website:

- Text on lavender is always ink. White on lavender is 1.6:1 and fails.
- Violet and mauve gray pass on white and on mist.
- `border` is decorative. An input must also be recognizable by its fill and label.

Colors that the website does not have, for this app only. Check their contrast on the screen where they are used:

| Token         | Value     | Use                               |
| ------------- | --------- | --------------------------------- |
| `danger`      | `#A3263B` | Errors, archive, delete. On white |
| `dangerSoft`  | `#FBE9EC` | Ground of an error message        |
| `success`     | `#23663A` | Published. On white               |
| `successSoft` | `#E6F4EA` | Ground of the published status    |

Panel colors of a collection: `LAVENDER` → lavender, `PETAL` → petal, `MIST` → mist, `OUTLINE` → white with an ink border.

Illustration paints, for the drawn nails only: lime `#B9D84A`, leaf `#3F9A4A`, pink `#F59AC0`, magenta `#E0558F`, lilac `#D3B8F2`, indigo `#5B48C9`, purple `#8F5FD6`, sky `#6FC6F0`, gold `#F0B93A`, mint `#CFE88A`, yellow `#FFC933`, cream `#FFE07A`.

## Type

Fredoka for titles, Figtree for everything else, from `@expo-google-fonts`. No other family.

| Role          | Font              | Size / line |
| ------------- | ----------------- | ----------- |
| Screen title  | Fredoka 500       | 28 / 34     |
| Section title | Fredoka 500       | 22 / 28     |
| Card title    | Fredoka 500       | 18 / 24     |
| Body, inputs  | Figtree 400       | 16 / 24     |
| Button, label | Figtree 600       | 16 / 24     |
| Help, status  | Figtree 400 / 600 | 14 / 20     |

Nothing under 14. Text must respect the font size of the phone: test at 200%.

## Shape and space

- Spacing scale: 4, 8, 12, 16, 24, 32, 48. Screen margin: 20, as on the website.
- Radius: 12 for inputs, 24 for photo cards and sheets, full for buttons.
- Borders over shadows. No gradients, glow or glass.
- Photos of products are always 4:5.

## Components

| Component          | Look                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Main button        | Ink pill, white text, at least 48 high. One per screen                                                                 |
| Secondary button   | 2 px ink outline                                                                                                       |
| Text button        | Violet                                                                                                                 |
| Destructive button | `danger` text, or `danger` ground in a confirmation                                                                    |
| Input              | Mist ground, radius 12, label always visible above. Violet border on focus, danger border and message on error         |
| Two-language field | One group with two labeled inputs, "Español" and "English". Never a tab that hides the missing one                     |
| Status             | Small pill with **text**: Borrador on mist, Publicado on `successSoft`, Archivado with a border. Never color alone     |
| Product row        | 4:5 photo with radius 12, name, price, status                                                                          |
| Sortable row       | The content and, at the end, a 48 dp handle with six dots. Only the handle drags, so the list still scrolls            |
| Read-only panel    | Thin border, radius 24. Title with a pencil at the end, then each value under its label                                |
| Nail frame         | Photo inside the nail outline with a 4 px ink border. Only for collections and empty states                            |
| Message            | Short, at the top: the bottom belongs to the main button and the keyboard. It does not carry the only copy of an error |

The nail outline, from the website, as border radii of a box in proportion 7:10: horizontal radius 50% on every corner; vertical radius 34% on top and 66% at the bottom. React Native has no elliptical radii, so draw it with `react-native-svg`.

Icons: `lucide-react-native`, the family the website uses. An icon alone needs an accessible name.

## Sticker moments

- **Sign in:** lavender ground, logo on a white card (the logo file has a white background), the orbit behind it.
- **Empty list:** one drawn nail and one sentence.
- **Published:** the orbit draws itself around the photo and the sparkles land. Once, under 900 ms, and it never blocks the next action.

The orbit and sparkle paths are in the website: `src/components/common/orbit.tsx` and `src/components/sections/hero-section.tsx`. The drawn nails are in `src/components/common/drawn-nails.tsx`.

## Motion

| Element | Motion                                                       |
| ------- | ------------------------------------------------------------ |
| Press   | Scale 0.97, 160 ms                                           |
| Screens | The platform's own transition                                |
| Sheets  | 280 ms in, 200 ms out                                        |
| Reorder | The row follows the finger, and the others make room, 200 ms |

- Curves of the website: ease-out `(0.23, 1, 0.32, 1)`, ease-in-out `(0.77, 0, 0.175, 1)`, drawer `(0.32, 0.72, 0, 1)`.
- Animate transform and opacity, on the UI thread.
- With "Remove animations" on in Android, keep only short fades.
- A light haptic on publish and on reorder. Nowhere else.

## Accessibility

- Touch targets of at least 48 × 48 dp.
- Every control has a role, a name and its state for TalkBack. Decoration is hidden from it.
- Errors are announced, and focus moves to the first wrong field.
- Reordering does not depend on dragging: the handle also offers "move up" and "move down" as TalkBack actions.

## Avoid

Generic dashboard looks, statistics cards, dark theme, emoji as icons, tabs that hide missing translations, and confirmation dialogs for anything that can be undone.
