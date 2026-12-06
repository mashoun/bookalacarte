<script setup lang="ts">
import type { GenreFilter } from '#shared/types/book'
import type { LibraryWebGLController } from '~/utils/libraryWebgl'

/**
 * Ambient & interactive WebGL overlay for the Book a la Carte reading alcove.
 * Renders sunlit dust motes stirred by pointer currents, a warm candlelit
 * reading-lantern glow following the cursor, storybook sparkle trails, and
 * golden ripples on click.
 *
 * Accessibility & Performance:
 * - Purely decorative: pointer-events-none and aria-hidden="true".
 * - Automatically disables itself when `prefers-reduced-motion: reduce` is set
 *   (including live media-query toggles).
 * - Positioned below BookModal (z-45 vs z-50) so dialogs remain crisp.
 * - Cleans up all WebGL programs, buffers, RAF loop, and listeners on unmount.
 */
const props = defineProps<{
  activeGenre: GenreFilter
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const isReducedMotion = ref(false)

let controller: LibraryWebGLController | null = null
let motionQuery: MediaQueryList | null = null

function stopEngine() {
  controller?.destroy()
  controller = null
}

function startEngine() {
  if (!import.meta.client || isReducedMotion.value || controller || !canvasRef.value) {
    return
  }
  controller = createLibraryWebGL({
    canvas: canvasRef.value,
    initialGenre: props.activeGenre,
  })
}

function handleMotionPreferenceChange(event: MediaQueryListEvent) {
  isReducedMotion.value = event.matches
  if (event.matches) {
    stopEngine()
  } else {
    nextTick(startEngine)
  }
}

watch(
  () => props.activeGenre,
  (genre) => {
    controller?.setGenre(genre)
  },
)

onMounted(() => {
  if (!import.meta.client) return
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  isReducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionPreferenceChange)

  if (!isReducedMotion.value) {
    startEngine()
  }
})

onUnmounted(() => {
  motionQuery?.removeEventListener('change', handleMotionPreferenceChange)
  motionQuery = null
  stopEngine()
})
</script>

<template>
  <canvas
    v-if="!isReducedMotion"
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-[45] h-full w-full mix-blend-screen"
    aria-hidden="true"
  />
</template>
