<script setup lang="ts">
import type { GenreFilter, GenreId, GenreShelf } from '#shared/types/book'

/**
 * Centered library header featuring the Book a la Carte display title,
 * cozy instructions, Nuxt UI genre filter pills, and the interactive
 * "Surprise me" discovery button.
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
      <UIcon
        name="i-lucide-book-open"
        class="size-8 shrink-0 text-gold drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)] sm:size-10"
        aria-hidden="true"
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
      <UButton
        type="button"
        :aria-pressed="activeGenre === 'all'"
        icon="i-lucide-library"
        size="md"
        variant="solid"
        color="neutral"
        class="min-h-[42px] cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-sm font-bold shadow-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso sm:min-h-[38px]"
        :class="
          activeGenre === 'all'
            ? 'border-gold-dark bg-sun text-sun-ink shadow-md hover:bg-gold'
            : 'border-wood-dark/80 bg-parchment text-ink hover:bg-parchment-deep'
        "
        @click="emit('selectGenre', 'all')"
      >
        <span>All shelves</span>
        <template #trailing>
          <UBadge
            color="neutral"
            variant="soft"
            size="sm"
            class="rounded-full bg-ink/12 px-1.5 py-0.5 text-xs leading-none font-bold text-current"
          >
            {{ totalBooks }}
          </UBadge>
        </template>
      </UButton>

      <UButton
        v-for="genre in genres"
        :key="genre.id"
        type="button"
        :aria-pressed="activeGenre === genre.id"
        :icon="GENRE_LUCIDE_ICONS[genre.id]"
        size="md"
        variant="solid"
        color="neutral"
        class="min-h-[42px] cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-sm font-bold shadow-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso sm:min-h-[38px]"
        :class="
          activeGenre === genre.id
            ? 'border-gold-dark bg-sun text-sun-ink shadow-md hover:bg-gold'
            : 'border-wood-dark/80 bg-parchment text-ink hover:bg-parchment-deep'
        "
        @click="emit('selectGenre', genre.id)"
      >
        <span>{{ genre.label }}</span>
        <template #trailing>
          <UBadge
            color="neutral"
            variant="soft"
            size="sm"
            class="rounded-full bg-ink/12 px-1.5 py-0.5 text-xs leading-none font-bold text-current"
          >
            {{ bookCountByGenre[genre.id] }}
          </UBadge>
        </template>
      </UButton>

      <UButton
        type="button"
        data-keep-highlight
        icon="i-lucide-dices"
        label="Surprise me"
        size="md"
        variant="solid"
        color="neutral"
        class="min-h-[42px] cursor-pointer rounded-full border-2 border-gold/55 bg-wood px-4 py-1.5 text-sm font-bold text-cream shadow-md transition-colors duration-150 hover:bg-wood-dark focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-espresso sm:min-h-[38px]"
        :ui="{ leadingIcon: 'text-gold' }"
        @click.stop="emit('surprise')"
      />
    </nav>
  </header>
</template>
