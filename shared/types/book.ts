export const GENRE_IDS = [
  'classic',
  'play',
  'adventure-survival',
  'science-fiction',
  'gothic-horror',
  'nonfiction',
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

export interface AlternateLink {
  label: string
  url: string
  note?: string
}

export interface GenreShelf {
  id: GenreId
  label: string
  icon: string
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
  sourceUrl: string
  sourceName: string
  alternateLink?: AlternateLink
  pdfPath: string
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
