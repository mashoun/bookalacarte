<script setup lang="ts">
import type { BookEntry } from '#shared/types/book'

/**
 * Parchment-and-walnut Book Details dialog built on Nuxt UI UModal, UButton,
 * and UBadge with direct PDF download CTA, browser/Google Drive PDF preview,
 * and optional public-domain source links.
 *
 * Accessibility:
 * - Inherits Reka UI Dialog focus trap, Escape/backdrop dismissal, scroll lock,
 *   and screen-reader title/description bindings via UModal.
 * - Preserves last rendered book during the close transition so content never
 *   flashes empty while animating out.
 */
const props = defineProps<{
  book: BookEntry | null
}>()

const emit = defineEmits<{
  close: []
}>()

const cachedBook = ref<BookEntry | null>(props.book)

watch(
  () => props.book,
  (nextBook) => {
    if (nextBook) {
      cachedBook.value = nextBook
    }
  },
  { immediate: true },
)

const isOpen = computed({
  get: () => Boolean(props.book),
  set: (value: boolean) => {
    if (!value) {
      emit('close')
    }
  },
})

const displayBook = computed(() => props.book ?? cachedBook.value)

const isExternalPdf = computed(() =>
  Boolean(displayBook.value && /^https?:\/\//i.test(displayBook.value.pdfPath)),
)

const openPdfHref = computed(() => displayBook.value?.pdfPath ?? '#')

const downloadPdfHref = computed(
  () => displayBook.value?.pdfDownloadUrl || displayBook.value?.pdfPath || '#',
)
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="displayBook ? `${displayBook.title} by ${displayBook.author}` : 'Book details'"
    :description="displayBook?.description ?? 'Book information and PDF download links'"
    :ui="{
      content: 'w-[calc(100vw-1.5rem)] max-w-lg p-0',
    }"
  >
    <template #content="{ close }">
      <div v-if="displayBook" class="relative max-h-[calc(100dvh-2rem)] overflow-y-auto bg-parchment text-ink">
        <!-- Top brass trim band -->
        <div class="h-2 w-full bg-gradient-to-r from-gold-dark via-gold to-gold-dark" />

        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="soft"
          size="md"
          square
          aria-label="Close book details"
          class="absolute top-4 right-4 h-10 w-10 cursor-pointer justify-center rounded-full border border-wood-dark/30 bg-parchment-deep/85 text-ink transition-colors duration-150 hover:bg-wood hover:text-cream focus-visible:ring-2 focus-visible:ring-sun"
          @click="close"
        />

        <div class="p-6 sm:p-7">
          <div class="flex items-start gap-4 pr-10">
            <!-- Miniature cover emblem matching the shelf spine tone -->
            <div
              class="relative flex h-24 w-16 shrink-0 flex-col items-center justify-center rounded-md border-2 border-gold px-1.5 text-center text-white shadow-md"
              :class="SPINE_COLOR_CLASSES[displayBook.spineColor]"
              aria-hidden="true"
            >
              <span class="absolute inset-x-1 top-2 h-0.5 bg-gold/90" />
              <UIcon name="i-lucide-book-open" class="size-6 text-parchment" />
              <span class="absolute inset-x-1 bottom-2 h-0.5 bg-gold/90" />
            </div>

            <div class="min-w-0">
              <UBadge
                color="primary"
                variant="subtle"
                size="sm"
                class="rounded-full bg-gold/40 px-2.5 py-0.5 text-xs font-bold tracking-wide text-ink uppercase ring-0"
              >
                {{ displayBook.genreLabel }} &middot; {{ displayBook.year }}
              </UBadge>

              <h2
                id="book-modal-title"
                class="mt-1.5 font-display text-2xl leading-tight font-bold text-ink"
              >
                {{ displayBook.title }}
              </h2>

              <p class="mt-0.5 text-sm font-semibold text-ink/75">
                by {{ displayBook.author }}
              </p>
            </div>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-ink/90 sm:text-[15px]">
            {{ displayBook.description }}
          </p>

          <!-- PDF specs badges -->
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <UBadge
              icon="i-lucide-file-text"
              color="neutral"
              variant="subtle"
              size="md"
              class="rounded-lg border border-wood-dark/25 bg-parchment-deep/80 px-2.5 py-1 text-xs font-bold text-ink/85 ring-0"
              :ui="{ leadingIcon: 'text-spine-burgundy' }"
            >
              {{ isExternalPdf ? 'Google Drive PDF' : 'Direct PDF' }}
            </UBadge>

            <UBadge
              icon="i-lucide-hard-drive"
              color="neutral"
              variant="subtle"
              size="md"
              class="rounded-lg border border-wood-dark/25 bg-parchment-deep/80 px-2.5 py-1 text-xs font-bold text-ink/85 ring-0"
              :ui="{ leadingIcon: 'text-wood-dark' }"
            >
              {{ displayBook.fileSizeLabel }}
            </UBadge>

            <UBadge
              v-if="displayBook.pageCount > 0"
              icon="i-lucide-book-open"
              color="neutral"
              variant="subtle"
              size="md"
              class="rounded-lg border border-wood-dark/25 bg-parchment-deep/80 px-2.5 py-1 text-xs font-bold text-ink/85 ring-0"
              :ui="{ leadingIcon: 'text-wood-dark' }"
            >
              {{ displayBook.pageCount }} pages
            </UBadge>
          </div>

          <!-- Primary & secondary PDF actions -->
          <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <UButton
              :to="downloadPdfHref"
              external
              :download="isExternalPdf ? undefined : displayBook.pdfFilename"
              :target="isExternalPdf ? '_blank' : undefined"
              :rel="isExternalPdf ? 'noopener noreferrer' : undefined"
              icon="i-lucide-download"
              label="Download PDF"
              size="lg"
              color="primary"
              variant="solid"
              class="min-h-[44px] flex-1 cursor-pointer justify-center rounded-full border-2 border-gold-dark bg-sun px-5 py-2.5 text-sm font-bold text-sun-ink shadow-md transition-colors duration-150 hover:bg-gold focus-visible:ring-2 focus-visible:ring-wood-dark focus-visible:ring-offset-2 focus-visible:ring-offset-parchment"
            />

            <UButton
              :to="openPdfHref"
              external
              target="_blank"
              rel="noopener noreferrer"
              icon="i-lucide-eye"
              label="Open PDF"
              size="lg"
              color="neutral"
              variant="solid"
              class="min-h-[44px] cursor-pointer justify-center rounded-full border-2 border-wood-dark/70 bg-wood px-4 py-2.5 text-sm font-bold text-cream shadow-sm transition-colors duration-150 hover:bg-wood-dark focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-parchment"
            />
          </div>

          <!-- Optional alternate reading links (e.g. Modern English Macbeth + original source) -->
          <div
            v-if="displayBook.sourceUrl || displayBook.alternateLink"
            class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-wood-dark/20 pt-3.5 text-xs text-ink/75"
          >
            <UButton
              v-if="displayBook.sourceUrl"
              :to="displayBook.sourceUrl"
              external
              target="_blank"
              rel="noopener noreferrer"
              icon="i-lucide-external-link"
              :label="`Read online (${displayBook.sourceName || 'Source'})`"
              variant="link"
              color="neutral"
              size="xs"
              class="px-0 font-semibold text-ink/80 underline decoration-wood-dark/40 underline-offset-2 hover:text-wood-dark"
            />

            <UButton
              v-if="displayBook.alternateLink"
              :to="displayBook.alternateLink.url"
              external
              target="_blank"
              rel="noopener noreferrer"
              :title="displayBook.alternateLink.note"
              icon="i-lucide-languages"
              :label="displayBook.alternateLink.label"
              variant="soft"
              color="neutral"
              size="xs"
              class="rounded-full bg-wood/15 px-2.5 py-1 font-bold text-wood-dark hover:bg-wood hover:text-cream"
            />
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
