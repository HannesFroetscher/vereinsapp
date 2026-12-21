/** Kategorien der Trainingseinheiten (gleiche Werte wie der Check in `training_units.category`). */
export const TRAINING_CATEGORIES = [
  {
    key: 'minispiele_aufwaermen',
    slug: 'minispiele-aufwaermen',
    label: 'Minispiele Aufwärmen',
    icon: '🔥',
  },
  { key: 'eins_gegen_eins', slug: '1-gegen-1', label: '1 gegen 1', icon: '⚔️' },
  { key: 'spielformen', slug: 'spielformen', label: 'Spielformen', icon: '🧩' },
  { key: 'abschlussspiele', slug: 'abschlussspiele', label: 'Abschlussspiele', icon: '🏁' },
] as const

export type TrainingCategory = (typeof TRAINING_CATEGORIES)[number]
export type TrainingCategoryKey = TrainingCategory['key']

export const categoryBySlug = (slug: string | undefined) =>
  TRAINING_CATEGORIES.find((c) => c.slug === slug)

/** Erlaubte Dateien je Einheit: PDF, Bild, animiertes GIF, kurzes Video (max. 50 MB). */
export const UNIT_FILE_ACCEPT =
  'application/pdf,image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm'
export const UNIT_FILE_MAX_BYTES = 50 * 1024 * 1024

export function fileKind(type: string | null): 'pdf' | 'image' | 'video' | null {
  if (!type) return null
  if (type === 'application/pdf') return 'pdf'
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  return null
}
