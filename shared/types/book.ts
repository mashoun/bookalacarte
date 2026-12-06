export const GENRE_IDS = [
  'classic',
  'fantasy',
  'play',
  'mystery-thriller',
  'adventure-survival',
  'science-fiction',
  'gothic-horror',
  'nonfiction',
  'humor',
  'realistic-fiction',
  'short-stories',
] as const

export type GenreId = (typeof GENRE_IDS)[number]

export type GenreFilter = 'all' | GenreId

export type ShelfSide = 'left' | 'right'

export const SPINE_COLOR_KEYS = [
  'sapphire',
  'terracotta',
  'plum',
  'forest',
  'rust',
  'indigo',
  'emerald',
  'crimson',
  'slate',
  'ochre',
  'teal',
  'burgundy',
] as const

export type SpineColorKey = (typeof SPINE_COLOR_KEYS)[number]

export type SpineSize = 'narrow' | 'medium' | 'wide'

export const ICON_NAMES = [
  'arrow_back',
  'auto_awesome',
  'auto_stories',
  'casino',
  'close',
  'description',
  'download',
  'explore',
  'hard_drive',
  'library_books',
  'local_library',
  'menu_book',
  'nights_stay',
  'open_in_new',
  'picture_as_pdf',
  'psychology',
  'rocket_launch',
  'search',
  'sentiment_very_satisfied',
  'theater_comedy',
  'translate',
  'visibility',
] as const

export type IconName = (typeof ICON_NAMES)[number]

export interface AlternateLink {
  label: string
  url: string
  note?: string
}

export interface GenreShelf {
  id: GenreId
  label: string
  icon: IconName
  side: ShelfSide
  maxPerRow: number
}

export interface BookEntry {
  id: string
  slug: string
  title: string
  author: string
  genreId: GenreId
  genreLabel: string
  year: string
  description: string
  sourceUrl?: string
  sourceName?: string
  alternateLink?: AlternateLink
  pdfPath: string
  pdfDownloadUrl?: string
  pdfFilename: string
  fileSizeBytes: number
  fileSizeLabel: string
  pageCount: number
  spineColor: SpineColorKey
  spineSize: SpineSize
}

export interface LibraryCatalog {
  siteName: string
  tagline: string
  genres: GenreShelf[]
  books: BookEntry[]
}
