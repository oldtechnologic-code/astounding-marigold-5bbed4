# Static assets and fonts

## Fonts

All fonts are local WOFF2 assets loaded with `next/font/local`; the app makes no Google Fonts or third-party font requests.

| Family               | Use                                 | Fontsource package/version                  | License                   |
| -------------------- | ----------------------------------- | ------------------------------------------- | ------------------------- |
| Newsreader           | Display, normal and italic variable | `@fontsource-variable/newsreader` 5.3.0     | SIL Open Font License 1.1 |
| Hanken Grotesk       | Latin interface variable            | `@fontsource-variable/hanken-grotesk` 5.3.0 | SIL Open Font License 1.1 |
| DM Mono              | Latin utility labels                | `@fontsource/dm-mono` 5.3.0                 | SIL Open Font License 1.1 |
| Noto Naskh Arabic    | Arabic display                      | `@fontsource/noto-naskh-arabic` 5.3.0       | SIL Open Font License 1.1 |
| IBM Plex Sans Arabic | Arabic interface                    | `@fontsource/ibm-plex-sans-arabic` 5.3.0    | SIL Open Font License 1.1 |

Font files are in `src/assets/fonts`; corresponding license texts are retained in `src/assets/fonts/licenses`. The loaded Latin subsets are intended for the requested French/English interface; the Arabic families provide Arabic coverage.

## Image input

- `assets/source/roadtrip-suv.jpg`: user-supplied 736 × 920 JPEG; general-use only, not a demo-fleet photo.
- `public/brand/ahmed-red-cars-logo.png`: the provided Ahmed Red Cars logo asset, used in the shared shell.
- `public/images/roadtrip-suv/manifest.json`: generated dimensions, static variants, and blur-data URL.

The image build script uses Sharp only at build time and writes static AVIF/WebP files to `public`. It never enlarges the source. No remote optimizer, image CDN, or hotlink is required.
