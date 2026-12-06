<script setup lang="ts">
import type { BookEntry, SpineColorKey } from '#shared/types/book'

/**
 * Parchment-and-walnut Book Details dialog with direct PDF download CTA,
 * browser PDF preview, and original public-domain source links.
 *
 * Accessibility:
 * - Uses role="dialog", aria-modal="true", and aria-labelledby.
 * - Closes on Escape key or backdrop click.
 * - Moves focus into the close button when opened and restores body scroll on close.
 */
const props = defineProps<{
  book: BookEntry | null
}>()

const emit = defineEmits<{
  close: []
}>()

const closeBtnRef = ref<HTMLButtonElement | null>(null)

const isExternalPdf = computed(() =>
  Boolean(props.book && /^https?:\/\//i.test(props.book.pdfPath)),
)

const openPdfHref = computed(() => props.book?.pdfPath ?? '#')

const downloadPdfHref = computed(
  () => props.book?.pdfDownloadUrl || props.book?.pdfPath || '#',
)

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

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.book) {
    emit('close')
  }
}

watch(
  () => props.book,
  async (currentBook) => {
    if (!import.meta.client) return
    if (currentBook) {
      document.body.style.overflow = 'hidden'
      await nextTick()
      closeBtnRef.value?.focus()
    } else {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="book"
        class="fixed inset-0 z-50 flex items-center justify-center bg-espresso/80 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        @click.self="emit('close')"
      >
        <div
          class="relative w-full max-w-lg overflow-hidden rounded-2xl border-4 border-wood bg-parchment text-ink shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-2 ring-wood-dark"
        >
          <!-- Top brass trim band -->
          <div class="h-2 w-full bg-gradient-to-r from-gold-dark via-gold to-gold-dark" />

          <button
            ref="closeBtnRef"
            type="button"
            class="absolute top-4 right-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-wood-dark/30 bg-parchment-deep/80 text-ink transition-colors duration-150 hover:bg-wood hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
            aria-label="Close book details"
            @click="emit('close')"
          >
            <MaterialIcon name="close" size-class="text-[20px]" />
          </button>

          <div class="p-6 sm:p-7">
            <div class="flex items-start gap-4 pr-10">
              <!-- Miniature cover emblem matching the shelf spine tone -->
              <div
                class="relative flex h-24 w-16 shrink-0 flex-col items-center justify-center rounded-md border-2 border-gold px-1.5 text-center text-white shadow-md"
                :class="SPINE_COLOR_CLASSES[book.spineColor]"
                aria-hidden="true"
              >
                <span class="absolute inset-x-1 top-2 h-0.5 bg-gold/90" />
                <MaterialIcon name="auto_stories" size-class="text-[24px] text-parchment" />
                <span class="absolute inset-x-1 bottom-2 h-0.5 bg-gold/90" />
              </div>

              <div class="min-w-0">
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-gold/40 px-2.5 py-0.5 text-xs font-bold tracking-wide text-ink uppercase"
                >
                  {{ book.genreLabel }} &middot; {{ book.year }}
                </span>

                <h2
                  id="book-modal-title"
                  class="mt-1.5 font-display text-2xl leading-tight font-bold text-ink"
                >
                  {{ book.title }}
                </h2>

                <p class="mt-0.5 text-sm font-semibold text-ink/75">
                  by {{ book.author }}
                </p>
              </div>
            </div>

            <p class="mt-4 text-sm leading-relaxed text-ink/90 sm:text-[15px]">
              {{ book.description }}
            </p>

            <!-- PDF specs pills -->
            <div class="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold text-ink/80">
              <span
                class="inline-flex items-center gap-1 rounded-lg border border-wood-dark/25 bg-parchment-deep/75 px-2.5 py-1"
              >
                <MaterialIcon name="picture_as_pdf" size-class="text-[16px] text-spine-burgundy" />
                <span>{{ isExternalPdf ? 'Google Drive PDF' : 'Direct PDF' }}</span>
              </span>
              <span
                class="inline-flex items-center gap-1 rounded-lg border border-wood-dark/25 bg-parchment-deep/75 px-2.5 py-1"
              >
                <MaterialIcon name="hard_drive" size-class="text-[16px] text-wood-dark" />
                <span>{{ book.fileSizeLabel }}</span>
              </span>
              <span
                v-if="book.pageCount > 0"
                class="inline-flex items-center gap-1 rounded-lg border border-wood-dark/25 bg-parchment-deep/75 px-2.5 py-1"
              >
                <MaterialIcon name="description" size-class="text-[16px] text-wood-dark" />
                <span>{{ book.pageCount }} pages</span>
              </span>
            </div>

            <!-- Primary & secondary PDF actions -->
            <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <a
                :href="downloadPdfHref"
                :download="isExternalPdf ? undefined : book.pdfFilename"
                :target="isExternalPdf ? '_blank' : undefined"
                :rel="isExternalPdf ? 'noopener noreferrer' : undefined"
                class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-gold-dark bg-sun px-5 py-2.5 text-sm font-bold text-sun-ink shadow-md transition-colors duration-150 hover:bg-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wood-dark focus-visible:ring-offset-2 focus-visible:ring-offset-parchment"
              >
                <MaterialIcon name="download" size-class="text-[20px]" />
                <span>Download PDF</span>
              </a>

              <a
                :href="openPdfHref"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-wood-dark/70 bg-wood px-4 py-2.5 text-sm font-bold text-cream shadow-sm transition-colors duration-150 hover:bg-wood-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-parchment"
              >
                <MaterialIcon name="visibility" size-class="text-[18px]" />
                <span>Open PDF</span>
              </a>
            </div>

            <!-- Optional alternate reading links (e.g. Modern English Macbeth + original source) -->
            <div
              v-if="book.sourceUrl || book.alternateLink"
              class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-wood-dark/20 pt-3.5 text-xs text-ink/75"
            >
              <a
                v-if="book.sourceUrl"
                :href="book.sourceUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-semibold underline decoration-wood-dark/40 underline-offset-2 transition-colors hover:text-wood-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
              >
                <MaterialIcon name="open_in_new" size-class="text-[14px]" />
                <span>Read online ({{ book.sourceName || 'Source' }})</span>
              </a>

              <a
                v-if="book.alternateLink"
                :href="book.alternateLink.url"
                target="_blank"
                rel="noopener noreferrer"
                :title="book.alternateLink.note"
                class="inline-flex items-center gap-1 rounded-full bg-wood/15 px-2.5 py-1 font-bold text-wood-dark transition-colors hover:bg-wood hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
              >
                <MaterialIcon name="translate" size-class="text-[14px]" />
                <span>{{ book.alternateLink.label }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
