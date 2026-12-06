/**
 * Nuxt UI v4 theme configuration tailored to Book a la Carte's sunlit reading room:
 * warm parchment surfaces, walnut wood frames, espresso ink typography, and brass gold highlights.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'amber',
      neutral: 'stone',
    },
    modal: {
      slots: {
        overlay: 'fixed inset-0 z-50 bg-espresso/75 backdrop-blur-xs',
        content:
          'z-50 bg-parchment text-ink border-4 border-wood rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-2 ring-wood-dark divide-y divide-wood-dark/20 overflow-hidden flex flex-col focus:outline-none',
        header: 'flex items-center gap-2 px-5 py-4 sm:px-6',
        body: 'flex-1 p-5 sm:p-6',
        footer: 'flex items-center justify-between gap-2 px-5 py-3.5 sm:px-6',
        title: 'font-display font-bold text-ink',
        description: 'text-sm text-ink/75',
        close:
          'absolute top-4 end-4 rounded-full border border-wood-dark/30 bg-parchment-deep/85 text-ink hover:bg-wood hover:text-cream',
      },
      variants: {
        overlay: {
          true: {
            overlay: 'bg-espresso/75 backdrop-blur-xs',
          },
        },
      },
    },
    commandPalette: {
      slots: {
        root: 'flex flex-col min-h-0 min-w-0 divide-y divide-wood-dark/20 bg-parchment text-ink',
        input:
          'px-2 [&>input]:h-12 [&>input]:text-[15px] [&>input]:font-medium [&>input]:text-ink [&>input]:placeholder:text-ink/55',
        close:
          'rounded-full text-ink/75 hover:bg-wood/15 hover:text-ink',
        back: 'p-1 rounded-full text-ink/75 hover:bg-wood/15 hover:text-ink',
        content: 'relative flex-1 min-h-0 overflow-hidden flex flex-col focus:outline-none',
        viewport: 'relative scroll-py-1.5 overflow-y-auto flex-1 focus:outline-none',
        group: 'p-2 isolate',
        empty: 'py-10 px-4 text-center text-sm text-ink/70',
        label:
          'px-2 py-1.5 font-display text-xs font-bold tracking-wider uppercase text-wood-dark',
        item: 'group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-lg select-none outline-none cursor-pointer before:absolute before:z-[-1] before:inset-px before:rounded-lg data-highlighted:not-data-disabled:before:bg-gold/35 data-highlighted:not-data-disabled:text-espresso transition-colors before:transition-colors',
        itemLeadingIcon: 'shrink-0 text-wood-dark group-data-highlighted:text-espresso',
        itemLabel: 'truncate space-x-1.5 text-ink/75',
        itemLabelBase:
          'font-semibold text-ink [&>mark]:text-espresso [&>mark]:bg-sun/70 [&>mark]:rounded-xs [&>mark]:px-0.5',
        itemLabelSuffix:
          'text-xs text-ink/65 [&>mark]:text-espresso [&>mark]:bg-sun/70 [&>mark]:rounded-xs [&>mark]:px-0.5',
        itemDescription:
          'truncate text-xs text-ink/65 [&>mark]:text-espresso [&>mark]:bg-sun/70 [&>mark]:rounded-xs [&>mark]:px-0.5',
        footer:
          'border-t border-wood-dark/20 bg-parchment-deep/80 px-3.5 py-2 text-xs text-ink/75',
      },
    },
    kbd: {
      base: 'inline-flex items-center justify-center px-1.5 rounded-md font-bold font-sans uppercase tracking-tight',
    },
  },
})
