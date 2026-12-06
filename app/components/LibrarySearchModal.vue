<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import type { BookEntry, GenreFilter, GenreId, GenreShelf } from '#shared/types/book'

/**
 * Parchment-and-walnut library card catalog search modal built with Nuxt UI
 * UModal + UCommandPalette (Fuse.js fuzzy search across title, author, year,
 * genre, and description).
 *
 * Keyboard Shortcuts:
 * - Cmd/Ctrl + K or `/` opens the search palette from anywhere on the page.
 * - Arrow keys navigate results, Enter opens the selected book or jumps to a shelf,
 *   and Escape closes the dialog cleanly.
 */
interface BookPaletteItem extends CommandPaletteItem {
  book: BookEntry
  slot: 'book'
}

interface ShelfPaletteItem extends CommandPaletteItem {
  genre: GenreShelf
  count: number
  slot: 'shelf'
}

const props = defineProps<{
  books: BookEntry[]
  genres: GenreShelf[]
  bookCountByGenre: Record<GenreId, number>
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  selectBook: [book: BookEntry]
  selectGenre: [genre: GenreFilter]
  surprise: []
}>()

const searchTerm = ref('')

// Reset search query each time the modal closes so reopening starts fresh
watch(open, (isOpen) => {
  if (!isOpen) {
    searchTerm.value = ''
  }
})

defineShortcuts({
  meta_k: {
    usingInput: true,
    handler: () => {
      open.value = !open.value
    },
  },
  '/': {
    usingInput: false,
    handler: () => {
      open.value = true
    },
  },
})

const groups = computed<CommandPaletteGroup<CommandPaletteItem>[]>(() => {
  const bookItems: BookPaletteItem[] = props.books.map((book) => ({
    id: `book-${book.id}`,
    label: book.title,
    suffix: `by ${book.author} · ${book.year}`,
    description: `${book.genreLabel} · ${book.description}`,
    slot: 'book',
    book,
    onSelect: () => {
      emit('selectBook', book)
    },
  }))

  const shelfItems: ShelfPaletteItem[] = props.genres.map((genre) => ({
    id: `shelf-${genre.id}`,
    label: genre.label,
    suffix: `${props.bookCountByGenre[genre.id]} books`,
    icon: GENRE_LUCIDE_ICONS[genre.id],
    slot: 'shelf',
    genre,
    count: props.bookCountByGenre[genre.id],
    onSelect: () => {
      open.value = false
      emit('selectGenre', genre.id)
    },
  }))

  const actionItems: CommandPaletteItem[] = [
    {
      id: 'action-surprise',
      label: 'Surprise me',
      suffix: 'Pick a random book from the shelves',
      icon: 'i-lucide-dices',
      onSelect: () => {
        open.value = false
        emit('surprise')
      },
    },
    {
      id: 'action-all-shelves',
      label: 'Show all shelves',
      suffix: `Clear genre filter (${props.books.length} books)`,
      icon: 'i-lucide-library',
      onSelect: () => {
        open.value = false
        emit('selectGenre', 'all')
      },
    },
  ]

  return [
    {
      id: 'books',
      label: searchTerm.value ? `Books matching "${searchTerm.value}"` : 'Books in the Library',
      items: bookItems,
    },
    {
      id: 'shelves',
      label: 'Jump to Shelf',
      items: shelfItems,
    },
    {
      id: 'actions',
      label: 'Quick Actions',
      items: actionItems,
    },
  ]
})

const fuseConfig = {
  fuseOptions: {
    ignoreLocation: true,
    threshold: 0.3,
    includeMatches: true,
    keys: ['label', 'suffix', 'description'],
  },
  resultLimit: 50,
  matchAllWhenSearchEmpty: true,
}

function isBookItem(item: CommandPaletteItem): item is BookPaletteItem {
  return 'book' in item
}

function isShelfItem(item: CommandPaletteItem): item is ShelfPaletteItem {
  return 'genre' in item
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Search Book a la Carte"
    description="Search books by title, author, genre, year, or keyword."
    :ui="{
      content: 'w-[calc(100vw-1.5rem)] max-w-2xl p-0',
    }"
  >
    <template #content>
      <!-- Top antique brass trim band matching BookModal -->
      <div class="h-2 w-full shrink-0 bg-gradient-to-r from-gold-dark via-gold to-gold-dark" />

      <UCommandPalette
        v-model:search-term="searchTerm"
        :groups="groups"
        :fuse="fuseConfig"
        icon="i-lucide-search"
        placeholder="Search titles, authors, genres, or keywords..."
        close
        class="max-h-[min(72vh,32rem)]"
        @update:open="open = $event"
      >
        <template #book-leading="{ item }">
          <span
            v-if="isBookItem(item)"
            class="relative inline-flex h-8 w-5 shrink-0 flex-col items-center justify-between rounded-[3px] border border-gold py-1 shadow-xs"
            :class="SPINE_COLOR_CLASSES[item.book.spineColor]"
            aria-hidden="true"
          >
            <span class="h-[1.5px] w-3 bg-gold/90" />
            <span class="h-[1.5px] w-3 bg-gold/90" />
          </span>
        </template>

        <template #book-trailing="{ item }">
          <div v-if="isBookItem(item)" class="hidden items-center gap-1.5 sm:flex">
            <UBadge
              color="neutral"
              variant="subtle"
              size="sm"
              class="rounded-full border border-wood-dark/25 bg-parchment-deep/90 text-[11px] font-bold text-ink"
            >
              {{ item.book.genreLabel }}
            </UBadge>
            <span class="min-w-[3.4rem] text-right text-[11px] font-bold text-ink/65">
              {{ item.book.fileSizeLabel }}
            </span>
          </div>
        </template>

        <template #shelf-trailing="{ item }">
          <UBadge
            v-if="isShelfItem(item)"
            color="primary"
            variant="subtle"
            size="sm"
            class="rounded-full bg-gold/35 text-[11px] font-bold text-ink ring-1 ring-wood-dark/25"
          >
            {{ item.count }}
          </UBadge>
        </template>

        <template #empty>
          <div class="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <UIcon name="i-lucide-book-open" class="size-7 text-wood-dark/65" />
            <p class="font-display text-base font-bold text-ink">
              No matching volumes found
            </p>
            <p class="max-w-[34ch] text-xs text-ink/70">
              Try searching by title, author (e.g. Agatha Christie, Roald Dahl, Shakespeare), or a shelf name.
            </p>
          </div>
        </template>

        <template #footer>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 font-semibold text-ink/80">
              <UIcon name="i-lucide-library" class="size-4 text-wood-dark" />
              <span>{{ books.length }} volumes &middot; {{ genres.length }} shelves</span>
            </span>

            <div class="hidden items-center gap-3 sm:flex">
              <span class="inline-flex items-center gap-1">
                <UKbd
                  value="enter"
                  size="sm"
                  class="bg-parchment text-ink ring-wood-dark/35"
                />
                <span>Open</span>
              </span>
              <span class="inline-flex items-center gap-1">
                <UKbd
                  value="escape"
                  size="sm"
                  class="bg-parchment text-ink ring-wood-dark/35"
                />
                <span>Close</span>
              </span>
            </div>
          </div>
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
