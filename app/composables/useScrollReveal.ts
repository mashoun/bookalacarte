/**
 * Bidirectional scroll-reveal composable for Book a la Carte.
 *
 * Elements animate smoothly when entering the viewport on BOTH scroll-down
 * (gliding upward from below) and scroll-up (gliding downward from above).
 *
 * Anti-flicker hysteresis:
 * - Elements reveal immediately once intersecting (`threshold: 0.02`).
 * - Elements only reset to `above` or `below` after fully exiting the viewport
 *   (`!entry.isIntersecting`), preventing oscillation at viewport edges.
 * - Elements start visible during SSR and when `prefers-reduced-motion: reduce`
 *   is enabled so content is never stuck hidden.
 */
export function useScrollReveal(containerRef: Ref<HTMLElement | null>) {
  let observer: IntersectionObserver | null = null
  let motionQuery: MediaQueryList | null = null

  function clearAll(root: HTMLElement) {
    for (const el of root.querySelectorAll<HTMLElement>('[data-scroll-reveal]')) {
      el.dataset.reveal = 'visible'
    }
  }

  function setupObserver() {
    if (!import.meta.client || !containerRef.value) return
    const root = containerRef.value

    if (motionQuery?.matches || typeof IntersectionObserver === 'undefined') {
      clearAll(root)
      return
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-scroll-reveal]'))
    if (targets.length === 0) return

    const vh = window.innerHeight

    // Seed initial offscreen states without flashing above-the-fold elements
    for (const el of targets) {
      const rect = el.getBoundingClientRect()
      if (rect.top >= vh) {
        el.dataset.reveal = 'below'
      } else if (rect.bottom <= 0) {
        el.dataset.reveal = 'above'
      } else {
        el.dataset.reveal = 'visible'
      }
    }

    observer = new IntersectionObserver(
      (entries) => {
        const viewportH = window.innerHeight
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          if (entry.isIntersecting) {
            el.dataset.reveal = 'visible'
          } else if (entry.boundingClientRect.bottom <= 0) {
            // Exited through the top: ready to animate downward on scroll-up
            el.dataset.reveal = 'above'
          } else if (entry.boundingClientRect.top >= viewportH) {
            // Exited through the bottom: ready to animate upward on scroll-down
            el.dataset.reveal = 'below'
          }
        }
      },
      {
        threshold: 0.02,
        rootMargin: '0px 0px -2% 0px',
      },
    )

    for (const el of targets) {
      observer.observe(el)
    }
  }

  function teardownObserver() {
    observer?.disconnect()
    observer = null
  }

  function handleMotionChange(event: MediaQueryListEvent) {
    teardownObserver()
    if (event.matches && containerRef.value) {
      clearAll(containerRef.value)
    } else {
      setupObserver()
    }
  }

  onMounted(() => {
    if (!import.meta.client) return
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    motionQuery.addEventListener('change', handleMotionChange)
    setupObserver()
  })

  onUnmounted(() => {
    motionQuery?.removeEventListener('change', handleMotionChange)
    motionQuery = null
    teardownObserver()
  })
}
