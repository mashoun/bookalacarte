<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{
  error: NuxtError
}>()

function returnToLibrary() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <UApp>
    <main class="flex min-h-screen items-center justify-center px-4 py-12">
      <div
        class="w-full max-w-md rounded-2xl border-4 border-wood bg-parchment p-7 text-center text-ink shadow-2xl ring-2 ring-wood-dark"
      >
        <UIcon name="i-lucide-book-open" class="mx-auto size-12 text-wood" aria-hidden="true" />
        <h1 class="mt-3 font-display text-3xl font-bold">
          {{ error.statusCode === 404 ? 'Page Not Found' : 'Something Went Wrong' }}
        </h1>
        <p class="mt-2 text-sm text-ink/80">
          {{
            error.statusCode === 404
              ? 'That shelf seems to be missing from Book a la Carte.'
              : error.message || 'An unexpected error occurred while opening the library.'
          }}
        </p>
        <UButton
          type="button"
          icon="i-lucide-arrow-left"
          label="Return to Book a la Carte"
          size="lg"
          color="primary"
          variant="solid"
          class="mt-6 min-h-[44px] cursor-pointer justify-center rounded-full border-2 border-gold-dark bg-sun px-5 py-2 text-sm font-bold text-sun-ink shadow-md transition-colors hover:bg-gold focus-visible:ring-2 focus-visible:ring-wood-dark"
          @click="returnToLibrary"
        />
      </div>
    </main>
  </UApp>
</template>
