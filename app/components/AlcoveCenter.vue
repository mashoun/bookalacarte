<script setup lang="ts">
/**
 * Centerpiece column of the 3D reading alcove: a warm sunlit arched window
 * overlooking misty mountain silhouettes above a wooden welcome desk.
 */
defineProps<{
  totalBooks: number
  totalGenres: number
}>()
</script>

<template>
  <aside aria-label="Library overview" class="alcove-mid" data-scroll-reveal>
    <div class="alcove-arch" aria-hidden="true" />

    <div class="alcove-desk text-center">
      <div class="mb-2 flex items-center justify-center gap-4 text-cream">
        <span
          class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/40 bg-espresso/45 shadow-inner"
        >
          <MaterialIcon name="auto_stories" size-class="text-[26px] text-parchment" />
        </span>
        <span
          class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/40 bg-espresso/45 shadow-inner"
        >
          <MaterialIcon name="download" size-class="text-[26px] text-sun" />
        </span>
        <span
          class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/40 bg-espresso/45 shadow-inner"
        >
          <MaterialIcon name="local_library" size-class="text-[26px] text-parchment" />
        </span>
      </div>

      <p class="font-display text-sm font-bold text-cream">
        Welcome to Book a la Carte
      </p>
      <p class="mt-1 text-xs leading-snug text-cream-muted">
        Pick any shelf across {{ totalGenres }} genres and open or download {{ totalBooks }} books
        straight to PDF.
      </p>
    </div>
  </aside>
</template>
