<script setup lang="ts">
import type { GenreFilter } from '#shared/types/book'

/**
 * Sticky parchment-and-brass search trigger bar that stays pinned near the top
 * of the viewport while scrolling through the bookshelves.
 *
 * Uses a 1px IntersectionObserver sentinel above the sticky container instead
 * of a scroll event handler to toggle its elevated pinned glass style with zero
 * scroll-jank overhead.
 */
defineProps<{
  totalBooks: number
  activeGenre: GenreFilter
  activeGenreLabel?: string
}>()

const emit = defineEmits<{
  openSearch: []
  clearGenre: []
  surprise: []
}>()

const sentinelRef = ref<HTMLElement | null>(null)
const isPinned = ref(false)

let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!import.meta.client || !sentinelRef.value || typeof IntersectionObserver === 'undefined') {
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (entry) {
        isPinned.value = !entry.isIntersecting
      }
    },
    { threshold: 0 },
  )

  observer.observe(sentinelRef.value)
})

onUnmounted(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <!-- Zero-height sentinel detects when the sticky bar pins to the viewport top -->
  <div ref="sentinelRef" class="mt-3 h-px w-full" aria-hidden="true" />

  <div
    class="sticky top-2.5 z-40 mx-auto w-full max-w-xl px-4 transition-all duration-300 ease-out sm:top-3"
  >
    <div
      class="flex items-center gap-2 rounded-full border-2 p-1 transition-all duration-300 ease-out"
      :class="
        isPinned
          ? 'border-gold/85 bg-espresso/90 shadow-[0_14px_34px_rgba(0,0,0,0.6),0_0_24px_rgba(255,205,90,0.18)] backdrop-blur-md'
          : 'border-gold/60 bg-espresso/60 shadow-[0_8px_22px_rgba(0,0,0,0.35)] backdrop-blur-xs'
      "
    >
      <UButton
        type="button"
        color="neutral"
        variant="ghost"
        size="lg"
        icon="i-lucide-search"
        block
        aria-label="Search library books, authors, and genres"
        class="group min-h-[42px] min-w-0 flex-1 cursor-pointer justify-between rounded-full px-3.5 py-1.5 text-sm font-semibold text-cream ring-0 transition-colors duration-150 hover:bg-wood/30 hover:text-cream focus-visible:ring-2 focus-visible:ring-sun"
        :ui="{
          leadingIcon: 'size-4 text-gold transition-transform duration-150 group-hover:scale-110',
        }"
        @click="emit('openSearch')"
      >
        <span class="flex-1 truncate text-left text-cream-muted group-hover:text-cream">
          Search {{ totalBooks }} books, authors, or shelves...
        </span>

        <template #trailing>
          <span class="hidden items-center gap-1 sm:inline-flex" aria-hidden="true">
            <UKbd
              value="meta"
              size="sm"
              class="border border-gold/40 bg-wood-dark/85 text-cream ring-0"
            />
            <UKbd
              value="K"
              size="sm"
              class="border border-gold/40 bg-wood-dark/85 text-cream ring-0"
            />
          </span>
        </template>
      </UButton>

      <!-- Active genre quick-clear chip when scrolled down with a shelf filter active -->
      <UButton
        v-if="isPinned && activeGenre !== 'all' && activeGenreLabel"
        type="button"
        trailing-icon="i-lucide-x"
        :label="activeGenreLabel"
        size="sm"
        color="primary"
        variant="solid"
        :aria-label="`Clear ${activeGenreLabel} filter`"
        class="hidden shrink-0 cursor-pointer rounded-full border border-gold-dark bg-sun px-2.5 py-1.5 text-xs font-bold text-sun-ink hover:bg-gold sm:inline-flex"
        @click="emit('clearGenre')"
      />

      <!-- Compact quick Surprise button appears seamlessly when pinned on scroll -->
      <UButton
        v-if="isPinned"
        type="button"
        data-keep-highlight
        icon="i-lucide-dices"
        size="md"
        square
        color="neutral"
        variant="solid"
        aria-label="Surprise me with a random book"
        title="Surprise me"
        class="h-10 w-10 shrink-0 cursor-pointer justify-center rounded-full border border-gold/55 bg-wood text-cream shadow-xs transition-colors hover:bg-wood-dark focus-visible:ring-2 focus-visible:ring-sun"
        :ui="{ leadingIcon: 'text-gold' }"
        @click.stop="emit('surprise')"
      />
    </div>
  </div>
</template>
