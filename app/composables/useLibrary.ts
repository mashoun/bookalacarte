import catalogJson from '~/data/books.json'
import type {
  BookEntry,
  GenreFilter,
  GenreId,
  GenreShelf,
  LibraryCatalog,
} from '#shared/types/book'

const catalog = catalogJson as LibraryCatalog

/**
 * Shared library state and interactions for Book a la Carte.
 * Uses Nuxt useState to guarantee SSR request isolation.
 */
export function useLibrary() {
  const activeGenre = useState<GenreFilter>('library-active-genre', () => 'all')
  const highlightedBookId = useState<string | null>('library-highlighted-book', () => null)
  const selectedBookId = useState<string | null>('library-selected-book', () => null)
  const isSearchOpen = useState<boolean>('library-search-open', () => false)

  const genres = computed<GenreShelf[]>(() => catalog.genres)
  const books = computed<BookEntry[]>(() => catalog.books)

  const leftShelves = computed<GenreShelf[]>(() =>
    catalog.genres.filter((genre) => genre.side === 'left'),
  )

  const rightShelves = computed<GenreShelf[]>(() =>
    catalog.genres.filter((genre) => genre.side === 'right'),
  )

  const selectedBook = computed<BookEntry | null>(() => {
    if (!selectedBookId.value) return null
    return catalog.books.find((book) => book.id === selectedBookId.value) ?? null
  })

  const bookCountByGenre = computed<Record<GenreId, number>>(() => {
    const counts: Record<GenreId, number> = {
      classic: 0,
      fantasy: 0,
      play: 0,
      'mystery-thriller': 0,
      'adventure-survival': 0,
      'science-fiction': 0,
      'gothic-horror': 0,
      nonfiction: 0,
      humor: 0,
      'realistic-fiction': 0,
      'short-stories': 0,
    }
    for (const book of catalog.books) {
      counts[book.genreId] += 1
    }
    return counts
  })

  function booksForGenre(genreId: GenreId): BookEntry[] {
    return catalog.books.filter((book) => book.genreId === genreId)
  }

  function selectGenre(genre: GenreFilter) {
    activeGenre.value = genre
    highlightedBookId.value = null

    if (import.meta.client && genre !== 'all') {
      const shelfEl = document.getElementById(`shelf-${genre}`)
      shelfEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  function pickSurpriseBook() {
    if (catalog.books.length === 0) return

    // Clear active genre dimming so the highlighted surprise book always stands out cleanly
    activeGenre.value = 'all'

    const candidates =
      catalog.books.length > 1 && highlightedBookId.value
        ? catalog.books.filter((book) => book.id !== highlightedBookId.value)
        : catalog.books

    const picked = candidates[Math.floor(Math.random() * candidates.length)]
    if (!picked) return

    highlightedBookId.value = picked.id

    if (import.meta.client) {
      const bookEl = document.getElementById(`book-${picked.id}`)
      bookEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  function openBookModal(book: BookEntry) {
    highlightedBookId.value = null
    selectedBookId.value = book.id
  }

  function closeBookModal() {
    selectedBookId.value = null
  }

  function openSearch() {
    isSearchOpen.value = true
  }

  function closeSearch() {
    isSearchOpen.value = false
  }

  /**
   * Transitions smoothly from the CommandPalette search overlay to the chosen
   * book's shelf position and details modal without colliding modal focus traps.
   */
  function selectBookFromSearch(book: BookEntry) {
    isSearchOpen.value = false
    activeGenre.value = 'all'

    if (import.meta.client) {
      const bookEl = document.getElementById(`book-${book.id}`)
      bookEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      window.setTimeout(() => {
        openBookModal(book)
      }, 90)
    } else {
      openBookModal(book)
    }
  }

  function clearHighlight() {
    highlightedBookId.value = null
  }

  return {
    siteName: catalog.siteName,
    tagline: catalog.tagline,
    genres,
    books,
    leftShelves,
    rightShelves,
    activeGenre,
    highlightedBookId,
    selectedBook,
    isSearchOpen,
    bookCountByGenre,
    booksForGenre,
    selectGenre,
    pickSurpriseBook,
    openBookModal,
    closeBookModal,
    openSearch,
    closeSearch,
    selectBookFromSearch,
    clearHighlight,
  }
}
