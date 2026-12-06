import type { GenreId, SpineColorKey } from '#shared/types/book'

/**
 * Shared Tailwind utility mappings for book spines and Nuxt UI Lucide genre icons
 * so shelves, modals, header filters, and the CommandPalette stay visually aligned.
 */
export const SPINE_COLOR_CLASSES = {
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
} as const satisfies Record<SpineColorKey, string>

export const GENRE_LUCIDE_ICONS = {
  classic: 'i-lucide-book-open',
  fantasy: 'i-lucide-sparkles',
  'adventure-survival': 'i-lucide-compass',
  'science-fiction': 'i-lucide-rocket',
  play: 'i-lucide-drama',
  'mystery-thriller': 'i-lucide-search',
  'gothic-horror': 'i-lucide-moon',
  nonfiction: 'i-lucide-brain',
  humor: 'i-lucide-smile',
  'realistic-fiction': 'i-lucide-users',
  'short-stories': 'i-lucide-scroll-text',
} as const satisfies Record<GenreId, string>
