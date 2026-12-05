export interface Brand {
  code: string
  name: string
  priceMult: number
  breakingKa: number
  qualityIndex: number
  leadDays: number
  country: string
}

/** Глобальные бренды — позже приезжают из таблицы public.brands */
export const BRANDS: readonly Brand[] = [
  { code: 'se', name: 'Schneider Electric', priceMult: 1.45, breakingKa: 6, qualityIndex: 92, leadDays: 7, country: 'FR' },
  { code: 'abb', name: 'ABB', priceMult: 1.4, breakingKa: 10, qualityIndex: 90, leadDays: 9, country: 'DE' },
  { code: 'hager', name: 'Hager', priceMult: 1.3, breakingKa: 6, qualityIndex: 86, leadDays: 8, country: 'DE' },
  { code: 'legrand', name: 'Legrand', priceMult: 1.25, breakingKa: 6, qualityIndex: 85, leadDays: 10, country: 'FR' },
  { code: 'iek', name: 'IEK', priceMult: 0.65, breakingKa: 4.5, qualityIndex: 68, leadDays: 4, country: 'RU' },
  { code: 'dekraft', name: 'DEKraft', priceMult: 0.7, breakingKa: 6, qualityIndex: 71, leadDays: 3, country: 'RU' },
]

export interface SkuLike {
  article: string
  kind: string
  amps: number | null
  poles: string | null
  price: number
  brandCode: string | null
  modules: number
}

/** Оценка эквивалентности для «умной замены» производителя, 0..100 */
export function equivalentScore(a: SkuLike, b: SkuLike): number {
  if (a.kind !== b.kind) return 0
  let score = 0
  if (a.amps === b.amps) score += 50
  if (a.poles === b.poles) score += 30
  if (a.modules === b.modules) score += 20
  return score
}

export function findEquivalents(source: SkuLike, pool: readonly SkuLike[], minScore = 80): SkuLike[] {
  return pool
    .filter((s) => s.article !== source.article)
    .map((s) => ({ sku: s, score: equivalentScore(source, s) }))
    .filter((x) => x.score >= minScore)
    .sort((a, b) => b.score - a.score || a.sku.price - b.sku.price)
    .map((x) => x.sku)
}

export function priceWithBrand(basePrice: number, brand: Brand): number {
  return Math.round(basePrice * brand.priceMult * 100) / 100
}
