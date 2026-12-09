# App icon family

One icon per program, on a 1024 grid: charcoal `#0E0E0C` rounded square (rx 224),
a yellow `#FFCA10` medal with a charcoal ring, a short charcoal Anton label,
and a distinct charcoal or yellow ornament so each app stays readable at 48px.
The family uses only yellow, charcoal, and cream/white (no green).
Label letters are outlined paths from Anton (OFL), so the SVGs need no web font.

Each folder has:

- `icon.svg`: master artwork
- `icon-512.png`, `icon-192.png`: rounded corners, transparent outside (web app manifest sizes)
- `apple-touch-icon.png`: 180 x 180, opaque full-bleed square (iOS applies its own corner mask)
- `mark.svg` and `lockup-light` / `lockup-dark` SVG and PNG files: the medal alone, and the medal plus the program name

The site shows `icon.svg` at the top left of each program card on the homepage and store, mapped by product id in `/js/app-icons.js`.

The site-wide brand mark (the yellow "A" medal at `/icons/logo.svg`, `/favicon.svg`, and `/apple-touch-icon.png`) is separate and was not changed.

| Program | Folder | Symbol + label | Home-screen / manifest icons |
| --- | --- | --- | --- |
| 7 Minutes / 22 Days | `22-day-7-minute-workout/` | stopwatch crown, `7` with `MINUTES` and `22 DAYS` | reader-app (app.coachsalimheyaime.com): `manifest.webmanifest` icons `/icons/icon-192-v5.png`, `/icons/icon-512-v5.png`, maskable 512, and its apple-touch icon. Those PWA files live in the reader-app repo, not this one |
| 75-Day | `75-day/` | yellow pinstripe on the ring, `75` | Buy/default mark for the 75-Day purchase (both tracks) |
| 75 All-In | `75-all-in/` | closed inner ring, `75` | this repo: `75-day/app/icons/75-all-in-{180,192,512}.png` and `75-all-in.svg`, plus `75-day/app/manifest.webmanifest` |
| 75 Adaptive | `75-adaptive/` | open ring and arrow, `75` | this repo: `75-day/app/icons/75-adaptive-{180,192,512}.png` and `75-adaptive.svg` (the app swaps `#app-apple-icon` by mode in `75-day/app/js/app.js`) |
| 5K and 10K plans | `doing-a-5k/` | checkered flag, `5K` | this repo: `doing-a-5k/app/manifest.webmanifest` and `doing-a-5k/app/icons/` (icon-192, icon-512, icon.svg, apple-touch-icon) |
| Walk to 5K | `walk-to-5k/` | staircase, `5K` | Level inside the 5K and 10K app |
| 5K Faster | `5k-faster/` | chevrons, `5K` | Level inside the 5K and 10K app |
| 10K | `10k/` | bars, `10K` | Level inside the 5K and 10K app |
| 5K to Half Marathon | `5k-to-half-marathon/` | double ring, `13.1` | this repo: `5k-to-half-marathon/app/manifest.webmanifest` and `5k-to-half-marathon/app/icons/` |
| 30-Day Whole Food Plan | `whole-food-plan/` | leaf, `30` | this repo: `whole-food-plan/app/manifest.webmanifest` and `whole-food-plan/app/icons/` |
| Functional Foundations | `functional-foundations/` | four-step pyramid, `FF` | Free program on the coach site; icon is stored here for the family |
| 5K 2-Pack | `5k-2-pack/` | two stacked tiles with a 2, `5K` | Older bundle mark, not in the current catalog; left unchanged |

Installed from the v2 concept set (Salim approved 1 December 2026).
