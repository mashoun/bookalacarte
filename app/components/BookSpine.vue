<script setup lang="ts">
import type { BookEntry, SpineColorKey, SpineSize } from '#shared/types/book'

/**
 * Interactive gold-banded vertical book spine.
 * Hovering or focusing lifts and tilts the spine while flipping open a parchment
 * preview card; clicking/tapping opens the Book Details modal with direct PDF download.
 */
const props = defineProps<{
  book: BookEntry
  isHighlighted: boolean
}>()

const emit = defineEmits<{
  open: [book: BookEntry]
}>()

const SPINE_COLOR_CLASSES: Record<SpineColorKey, string> = {
  sapphire: 'bg-spine-sapphire',
  terracotta: 'bg-spine-terracotta',
  plum: 'bg-spine-plum',
  forest: 'bg-spine-forest',
  rust: 'bg-spine-rust',
  indigo: 'bg-spine-indigo',
  emerald: 'bg-spine-emerald',
  crimson: 'bg-spine-crimson',
  slate: 'bg-spine-slate',
  ochre: 'bg-spine-ochre',
  teal: 'bg-spine-teal',
  burgundy: 'bg-spine-burgundy',
}

/**
 * Touch ergonomics: On mobile viewports, every interactive spine maintains at least
 * a 44px width (w-11) for comfortable tapping; on desktop it varies subtly for
 * organic shelf rhythm.
 */
const SPINE_SIZE_CLASSES: Record<SpineSize, string> = {
  narrow: 'w-11 h-32 md:w-10 md:h-28',
  medium: 'w-12 h-34 md:w-12 md:h-30',
  wide: 'w-14 h-36 md:w-15 md:h-32',
}

const spineClasses = computed(() => [
  SPINE_COLOR_CLASSES[props.book.spineColor],
  SPINE_SIZE_CLASSES[props.book.spineSize],
])
</script>

<template>
  <div
    :id="`book-${book.id}`"
    class="book-slot"
    :class="{ 'is-highlighted': isHighlighted }"
  >
    <button
      type="button"
      class="book-spine"
      :class="spineClasses"
      :aria-label="`${book.title} by ${book.author} — open details and download PDF`"
      @click="emit('open', book)"
    >
      <span class="pointer-events-none select-none">{{ book.title }}</span>
    </button>

    <!-- Desktop hover/focus & Surprise-me parchment preview popover -->
    <span class="book-tip" aria-hidden="true">
      <strong class="block font-display text-[15px] leading-tight font-bold text-ink">
        {{ book.title }}
      </strong>
      <em class="mt-0.5 block text-xs leading-snug text-ink/80 not-italic">
        {{ book.author }} &middot; {{ book.year }}
      </em>
      <span
        class="mt-2 inline-flex items-center gap-1 rounded-full bg-sun/85 px-2.5 py-0.5 text-[11px] font-bold text-sun-ink"
      >
        <MaterialIcon name="download" size-class="text-[13px]" />
        <span>PDF {{ book.fileSizeLabel }}</span>
      </span>
    </span>
  </div>
</template>
