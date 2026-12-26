# Chroma — Color Studio v1.0

Chroma is an original, offline-first React progressive web app for graphic designers and UI/UX designers. It is inspired by the composition principles of Sanzo Wada's *A Dictionary of Color Combinations* (Seigensha, 2010).

## What is included

- All 348 numbered color combinations (120 pairs, 120 triples, 108 four-color sets), source-page references, and 159 numbered color specimens sampled from the supplied book scan.
- Search and filter the archive by size, contrast, hue/lightness profile, and favorites. Inspect color names and printed CMYK transcriptions in the reference index.
- Build 2–8-color palettes using the color picker, HEX and HSL controls, shuffle, lock, move, remove, add, undo, and seven harmony methods.
- Explore color proportions, assign semantic design roles, preview a dashboard, poster, and brand identity, and test text contrast with a pairwise matrix.
- Extract dominant colors from a local image; no image is uploaded.
- Save collections and favorites locally, with JSON backup and merge import. Export HEX, CSS tokens, JSON, PNG and SVG.
- Six color-learning lessons with reflection notes and completion tracking.
- Light/dark appearance, responsive layouts, installable PWA manifest/icons and versioned offline caching.

## Deploy on GitHub Pages (recommended: GitHub Actions)

1. Extract the **Chroma-v1.0-React-Source.zip** archive.
2. Create a repository (for example `chroma`), use the `main` branch, and commit the extracted **contents** into its root. Include the hidden `.github/workflows/deploy.yml` file. Do not commit `node_modules` or `dist`.
3. In the repository choose **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Push to main; the supplied workflow installs dependencies, runs tests, builds and deploys. If the first run predates the Pages setting, open Actions and manually run/re-run **Deploy Chroma to GitHub Pages**.
5. Once Pages reports success, open the HTTPS site. Wait for the first complete load so the service worker caches the application. Subsequent visits can work offline.

The app uses relative paths and does not need a repository-specific base URL. The workflow uses Node.js 22. Nothing has been published to a repository by the author of this package.

### Alternative: upload the prebuilt GitHub Pages ZIP

Extract **Chroma-v1.0-GitHub-Pages.zip** and commit its **contents** directly to the root of a new or intended static repository. The root must contain `index.html`, `assets/`, `sw.js`, `manifest.webmanifest`, and `.nojekyll`. Go to Settings → Pages → Source → Deploy from a branch → main and / (root), then Save. Do not use the source and prebuilt ZIP approaches in the same root.

## Run or build locally

Requires Node.js 22 (or compatible Vite 7 Node version).

```bash
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Offline behavior and installation require HTTPS or localhost and the production build. Do not open `index.html` directly with file://.

## Install on a phone

Open the published HTTPS URL in Chrome on Android. Use Install app or Add to Home screen in the browser menu; Chroma also has an Install app entry in its sidebar. On iOS Safari use Share → Add to Home Screen. Availability depends on browser and platform. The manifest includes 192/512 pixel icons and a maskable icon.

## Export and data protection

All saved palettes, favorites, lesson notes and the current draft are stored in browser localStorage for the site origin. They are **not** synchronized to another device or an account. Use Backup collection and Import palette if you change device, browser, repository URL, or clear site data. Imports validate palette color values and merge backup records. Image extraction runs locally using Canvas.

## Source and measurement notes

The archive and indexed colors in `src/wada.json` are digital RGB samples derived from the user's supplied 356-page 2010 edition PDF. They are not calibrated originals. English color names and CMYK values are best-effort reference-index transcriptions; number 52's name is uncertain. The inspector estimates nearest reference colors using RGB distance, rather than claiming exact original identity. The archive filter categories are analytical heuristics based on measured scan colors, not Wada's assigned categories. Harmony generators are contemporary HSL-based tools; the Wada-inspired method is an original interpretation, not an original Wada formula. WCAG-style contrast thresholds are useful checks, not a guarantee of whole-interface accessibility. Use an ICC-managed proof for professional print work.

No complete book pages, scans or extended passages are included. The six lessons are original summaries and exercises. The app is an independently created tool and not endorsed by the book publisher.

## Verification

- 7 automated Node tests cover all source data counts, conversion and contrast, harmony generation, proportions, roles, validation, SVG safety, and image pixel sampling.
- Executed production build successfully.
- Exercised production build with Chromium at a repository-style subdirectory on desktop (1440px) and mobile (390px); checked archive browsing, filters, favorite, saved collection, persistence, editor, locks and harmony generation, color index, image extraction, export (CSS, PNG, SVG and JSON), JSON import, backup export, lesson progress, theme, mobile menu and eight-color display, and offline reload/archiving.
- Actual device installation and public deployment have not been verified; those require the published HTTPS GitHub Pages site.
