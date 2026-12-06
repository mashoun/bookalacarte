<script setup lang="ts">
const {
  siteName,
  tagline,
  genres,
  books,
  leftShelves,
  rightShelves,
  activeGenre,
  highlightedBookId,
  selectedBook,
  bookCountByGenre,
  booksForGenre,
  selectGenre,
  pickSurpriseBook,
  openBookModal,
  closeBookModal,
  clearHighlight,
} = useLibrary()

const config = useRuntimeConfig()
const siteUrl = computed(() => config.public.siteUrl.replace(/\/+$/, ''))

const pageTitle = `${siteName} — Digital Bookshelf & Free PDF Library`
const pageDescription = `Explore ${books.value.length} books across ${genres.value.length} shelves in a cozy digital library. Browse Classics, Fantasy & Magic, Mystery & Thriller, Plays, Adventure, Sci-Fi, Gothic & Nonfiction and open or download any book as a PDF.`

useServerSeoMeta({
  robots: 'index, follow',
  author: siteName,
  ogType: 'website',
  ogSiteName: siteName,
  twitterCard: 'summary_large_image',
})

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogUrl: () => `${siteUrl.value}/`,
  ogImage: () => `${siteUrl.value}/og-image.png`,
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: () => `${siteUrl.value}/og-image.png`,
})

const jsonLd = computed(() =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: siteName,
    description: pageDescription,
    url: `${siteUrl.value}/`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: books.value.length,
      itemListElement: books.value.map((book, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Book',
          name: book.title,
          author: {
            '@type': 'Person',
            name: book.author,
          },
          genre: book.genreLabel,
          datePublished: book.year,
          description: book.description,
          isAccessibleForFree: true,
          encoding: {
            '@type': 'MediaObject',
            encodingFormat: 'application/pdf',
            contentUrl:
              book.pdfDownloadUrl ||
              (/^https?:\/\//i.test(book.pdfPath)
                ? book.pdfPath
                : `${siteUrl.value}${book.pdfPath}`),
          },
        },
      })),
    },
  }),
)

useHead(() => ({
  link: [{ rel: 'canonical', href: `${siteUrl.value}/` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: jsonLd.value,
    },
  ],
}))

function handleStageClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (highlightedBookId.value && !target?.closest('.book-slot, [data-keep-highlight]')) {
    clearHighlight()
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col pb-10" @click="handleStageClick">
    <!-- Skip link for keyboard accessibility -->
    <a
      href="#library-shelves"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-sun focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-sun-ink focus:shadow-lg"
    >
      Skip to bookshelves
    </a>

    <LibraryHeader
      :site-name="siteName"
      :tagline="tagline"
      :genres="genres"
      :active-genre="activeGenre"
      :book-count-by-genre="bookCountByGenre"
      :total-books="books.length"
      @select-genre="selectGenre"
      @surprise="pickSurpriseBook"
    />

    <!-- Live region announces active shelf filter changes to screen readers -->
    <p class="sr-only" aria-live="polite">
      {{
        activeGenre === 'all'
          ? `Showing all ${books.length} books across ${genres.length} shelves.`
          : `Highlighting ${genres.find((g) => g.id === activeGenre)?.label ?? ''} shelf.`
      }}
    </p>

    <main id="library-shelves" class="alcove-stage flex-1">
      <!-- Left 3D angled bookcase wall -->
      <div class="alcove-wall-left flex flex-col gap-5">
        <BookShelf
          v-for="shelf in leftShelves"
          :key="shelf.id"
          :shelf="shelf"
          :books="booksForGenre(shelf.id)"
          :is-dimmed="activeGenre !== 'all' && activeGenre !== shelf.id"
          :highlighted-book-id="highlightedBookId"
          @open-book="openBookModal"
        />
      </div>

      <!-- Center sunlit arched window & wooden welcome desk -->
      <AlcoveCenter :total-books="books.length" :total-genres="genres.length" />

      <!-- Right 3D angled bookcase wall -->
      <div class="alcove-wall-right flex flex-col gap-5">
        <BookShelf
          v-for="shelf in rightShelves"
          :key="shelf.id"
          :shelf="shelf"
          :books="booksForGenre(shelf.id)"
          :is-dimmed="activeGenre !== 'all' && activeGenre !== shelf.id"
          :highlighted-book-id="highlightedBookId"
          @open-book="openBookModal"
        />
      </div>
    </main>

    <footer class="mx-auto mt-10 max-w-[62ch] px-4 text-center text-sm leading-relaxed text-cream-muted font-mono">
      <p>version 1.0.3</p>
    </footer>

    <BookModal :book="selectedBook" @close="closeBookModal" />
  </div>
</template>
