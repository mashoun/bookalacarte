<script setup lang="ts">
import type { BookEntry, GenreShelf } from '#shared/types/book'

/**
 * Wooden bookcase component with brass top plaque, recessed interior rows,
 * deterministic decorative filler spines (desktop only), wooden shelf planks,
 * and a static inline SVG genre emblem in the bottom corner.
 */
const props = defineProps<{
  shelf: GenreShelf
  books: BookEntry[]
  isDimmed: boolean
  highlightedBookId: string | null
}>()

const emit = defineEmits<{
  openBook: [book: BookEntry]
}>()

interface FillerSpineSpec {
  id: string
  colorClass: string
  sizeClass: string
}

const FILLER_COLORS = [
  'bg-filler-slate',
  'bg-filler-walnut',
  'bg-filler-mahogany',
  'bg-filler-umber',
  'bg-filler-olive',
  'bg-filler-moss',
  'bg-filler-brick',
] as const

const FILLER_SIZES = [
  'w-3 h-22',
  'w-3.5 h-26',
  'w-4 h-24',
  'w-2.5 h-20',
  'w-3.5 h-28',
  'w-3 h-25',
] as const

/**
 * Deterministic hash ensures SSR and client render identical decorative filler books
 * with zero hydration mismatch.
 */
function buildFillers(seedKey: string, count: number): FillerSpineSpec[] {
  let seed = 0
  for (let i = 0; i < seedKey.length; i++) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) % 997
  }
  const list: FillerSpineSpec[] = []
  for (let i = 0; i < count; i++) {
    const colorIdx = (seed + i * 3) % FILLER_COLORS.length
    const sizeIdx = (seed + i * 5) % FILLER_SIZES.length
    list.push({
      id: `${seedKey}-${i}`,
      colorClass: FILLER_COLORS[colorIdx] ?? 'bg-filler-walnut',
      sizeClass: FILLER_SIZES[sizeIdx] ?? 'w-3 h-24',
    })
  }
  return list
}

const rows = computed<BookEntry[][]>(() => {
  const result: BookEntry[][] = []
  const perRow = Math.max(1, props.shelf.maxPerRow)
  for (let i = 0; i < props.books.length; i += perRow) {
    result.push(props.books.slice(i, i + perRow))
  }
  if (result.length === 0) result.push([])
  return result
})
</script>

<template>
  <section
    :id="`shelf-${shelf.id}`"
    :aria-labelledby="`heading-${shelf.id}`"
    class="bookcase"
    :class="{ 'is-dim': isDimmed }"
  >
    <h2 :id="`heading-${shelf.id}`" class="bookcase-sign">
      <MaterialIcon :name="shelf.icon" size-class="text-[16px]" />
      <span>{{ shelf.label }}</span>
    </h2>

    <div class="bookcase-frame">
      <div v-for="(rowBooks, rowIndex) in rows" :key="`${shelf.id}-row-${rowIndex}`">
        <div
          class="flex flex-wrap items-end gap-2 px-3.5 pt-7 lg:flex-nowrap lg:gap-1 lg:px-3"
        >
          <!-- Left decorative filler books (desktop only; hidden on dense 4-book rows below xl) -->
          <span
            v-for="filler in buildFillers(
              `${shelf.id}-${rowIndex}-start`,
              rowBooks.length === 1 ? 3 : rowBooks.length >= 4 ? 1 : 2,
            )"
            :key="filler.id"
            class="filler-spine"
            :class="[
              filler.colorClass,
              filler.sizeClass,
              rowBooks.length >= 4 ? 'hidden xl:block' : 'hidden lg:block',
            ]"
            aria-hidden="true"
          />

          <template v-for="(book, bookIndex) in rowBooks" :key="book.id">
            <BookSpine
              :book="book"
              :is-highlighted="highlightedBookId === book.id"
              @open="emit('openBook', $event)"
            />

            <!-- Spacer filler books between real volumes (desktop only) -->
            <span
              v-for="filler in buildFillers(
                `${shelf.id}-${rowIndex}-mid-${bookIndex}`,
                rowBooks.length === 1 ? 3 : rowBooks.length >= 4 ? 1 : 2,
              )"
              :key="filler.id"
              class="filler-spine"
              :class="[
                filler.colorClass,
                filler.sizeClass,
                rowBooks.length >= 4 ? 'hidden xl:block' : 'hidden lg:block',
              ]"
              aria-hidden="true"
            />
          </template>

          <!-- Genre emblem tucked into the right corner of the final shelf row -->
          <span
            v-if="rowIndex === rows.length - 1"
            class="ml-auto hidden pb-1.5 pl-2 text-gold/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] xl:inline-flex"
            aria-hidden="true"
          >
            <MaterialIcon :name="shelf.icon" size-class="text-[28px]" />
          </span>
        </div>

        <div
          class="bookcase-plank"
          :class="{ 'bookcase-plank-bottom': rowIndex === rows.length - 1 }"
        />
      </div>
    </div>
  </section>
</template>
