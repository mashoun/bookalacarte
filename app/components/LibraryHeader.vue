<script setup lang="ts">
import type { GenreFilter, GenreId, GenreShelf } from '#shared/types/book'

/**
 * Centered library header featuring the Book a la Carte display title,
 * cozy instructions, genre filter pills with Google Material Symbols,
 * and the interactive "Surprise me" discovery button.
 *
 * Layout note: `relative z-20` ensures header buttons remain cleanly clickable
 * above the 3D perspective edges of the bookcases on desktop viewports.
 */
defineProps<{
  siteName: string
  tagline: string
  genres: GenreShelf[]
  activeGenre: GenreFilter
  bookCountByGenre: Record<GenreId, number>
  totalBooks: number
}>()

const emit = defineEmits<{
  selectGenre: [genre: GenreFilter]
  surprise: []
}>()
</script>

<template>
  <header class="relative z-20 mx-auto max-w-6xl px-4 pt-6 pb-2 text-center">
    <div class="inline-flex items-center justify-center gap-2.5 sm:gap-3">
      <MaterialIcon
        name="menu_book"
        size-class="text-[32px] sm:text-[40px] text-gold drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
      />
      <h1
        class="font-display text-[clamp(2rem,5.5vw,3.25rem)] leading-tight font-bold tracking-tight text-cream drop-shadow-[0_3px_12px_rgba(0,0,0,0.45)]"
      >
        {{ siteName }}
      </h1>
    </div>

    <p class="mx-auto mt-2 max-w-[54ch] text-sm leading-relaxed text-cream-muted sm:text-base">
      {{ tagline }}
    </p>

    <nav
      aria-label="Filter library shelves by genre"
      class="mt-4 flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        :aria-pressed="activeGenre === 'all'"
        class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso"
        :class="
          activeGenre === 'all'
            ? 'border-gold-dark bg-sun text-sun-ink shadow-md'
            : 'border-wood-dark/80 bg-parchment text-ink hover:bg-parchment-deep'
        "
        @click="emit('selectGenre', 'all')"
      >
        <MaterialIcon name="library_books" size-class="text-[17px]" />
        <span>All shelves</span>
        <span class="rounded-full bg-ink/12 px-1.5 py-0.5 text-xs leading-none">
          {{ totalBooks }}
        </span>
      </button>

      <button
        v-for="genre in genres"
        :key="genre.id"
        type="button"
        :aria-pressed="activeGenre === genre.id"
        class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso"
        :class="
          activeGenre === genre.id
            ? 'border-gold-dark bg-sun text-sun-ink shadow-md'
            : 'border-wood-dark/80 bg-parchment text-ink hover:bg-parchment-deep'
        "
        @click="emit('selectGenre', genre.id)"
      >
        <MaterialIcon :name="genre.icon" size-class="text-[17px]" />
        <span>{{ genre.label }}</span>
        <span class="rounded-full bg-ink/12 px-1.5 py-0.5 text-xs leading-none">
          {{ bookCountByGenre[genre.id] }}
        </span>
      </button>

      <button
        type="button"
        data-keep-highlight
        class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-gold/55 bg-wood px-4 py-1.5 text-sm font-bold text-cream shadow-md transition-colors duration-150 hover:bg-wood-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso"
        @click.stop="emit('surprise')"
      >
        <MaterialIcon name="casino" size-class="text-[18px] text-gold" />
        <span>Surprise me</span>
      </button>
    </nav>
  </header>
</template>
