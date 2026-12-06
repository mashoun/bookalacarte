# Book a la Carte

A cozy, responsive 3D reading-alcove digital library built with **Nuxt 4**, **Tailwind CSS v4**, **TypeScript**, and **Firebase Static Hosting**. Browse a library of free books across 11 genres, including Humor, Realistic Fiction and Short Stories, and download any volume directly as a cleanly typeset PDF.

## Stack

- **Nuxt 4** (Static Site Generation via `nuxt generate` -> `.output/public`)
- **Tailwind CSS v4** (`@tailwindcss/vite`, CSS-first `@theme` tokens)
- **TypeScript** (`strict: true`)
- **Google Fonts** (`Fraunces` and `Nunito`) & **static inline SVG icons** ([app/components/MaterialIcon.vue](app/components/MaterialIcon.vue))
- **Static JSON catalog** ([app/data/books.json](app/data/books.json))
- **Firebase Hosting** ([firebase.json](firebase.json))

## Commands

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Run strict TypeScript check
pnpm typecheck

# Generate static site for Firebase Hosting (.output/public)
pnpm generate

# Preview static build locally
pnpm preview

# Re-fetch & regenerate all 15 book PDFs into public/books/
pnpm fetch-books
```

## Deploying to Firebase Static Hosting

### Manual Deploy

1. Build the static site (defaults to `https://bookalacarte.web.app` for canonical SEO tags):
   ```bash
   pnpm generate
   ```
2. Sign in and select your Firebase project (one-time):
   ```bash
   firebase login
   firebase use --add
   ```
3. Deploy static assets and PDFs:
   ```bash
   firebase deploy --only hosting
   ```

### Automatic Deploy on Push to `main`

[.github/workflows/firebase-hosting-merge.yml](.github/workflows/firebase-hosting-merge.yml) builds and deploys to the `live` Firebase Hosting channel on every push to `main`.

To enable it once, add the `FIREBASE_SERVICE_ACCOUNT_BOOKALACARTE` repository secret on GitHub (either by running `firebase init hosting:github` and choosing not to overwrite the workflow file, or by uploading a Firebase Hosting Admin service account JSON key under **Settings → Secrets and variables → Actions**).
