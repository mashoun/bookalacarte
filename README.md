# Book a la Carte

A cozy, responsive 3D reading-alcove digital library built with **Nuxt 4**, **Tailwind CSS v4**, **TypeScript**, and **Firebase Static Hosting**. Browse 15 public-domain classic books across 6 genres and download any volume directly as a cleanly typeset PDF.

## Stack

- **Nuxt 4** (Static Site Generation via `nuxt generate` -> `.output/public`)
- **Tailwind CSS v4** (`@tailwindcss/vite`, CSS-first `@theme` tokens)
- **TypeScript** (`strict: true`)
- **Google Fonts** (`Fraunces`, `Nunito`, and `Material Symbols Rounded`)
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

1. Build the static site (optionally set your custom domain / Firebase Hosting URL for canonical SEO tags):
   ```bash
   NUXT_PUBLIC_SITE_URL=https://your-project.web.app pnpm generate
   ```
2. Sign in and select your Firebase project:
   ```bash
   firebase login
   firebase use --add
   ```
3. Deploy static assets and PDFs:
   ```bash
   firebase deploy --only hosting
   ```
