/** Номинальные токи автоматов, А */
export const BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250] as const

/** Сечения медного кабеля, мм² */
export const CABLES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95] as const

/** Длительно допустимый ток кабеля, А */
export const CABLE_AMPACITY: Record<number, number> = {
  1.5: 16,
  2.5: 25,
  4: 32,
  6: 40,
  10: 50,
  16: 63,
  25: 80,
  35: 100,
  50: 125,
  70: 160,
  95: 200,
}

const RHO_CU = 0.0175

export type BreakerCurve = 'B' | 'C' | 'D'
export type PhaseCount = 1 | 3

/** Ближайшее стандартное значение из ряда, не меньшее заданного */
export const nextStd = (v: number, arr: readonly number[]): number =>
  arr.find((x) => x >= v) ?? arr[arr.length - 1]

/** Ток линии: 1ф — I = P/(U·cosφ), 3ф — I = P/(√3·U·cosφ) */
export function lineCurrent(kw: number, phases: PhaseCount, cos: number): number {
  return phases === 3 ? (kw * 1000) / (Math.sqrt(3) * 400 * cos) : (kw * 1000) / (230 * cos)
}

/** Падение напряжения, %: ΔU = k·ρ·L·I/(S·U)·100 */
export function voltageDrop(i: number, mm2: number, len: number, phases: PhaseCount): number {
  const k = phases === 3 ? Math.sqrt(3) : 2
  const u = phases === 3 ? 400 : 230
  return +(((k * RHO_CU * len * i) / (mm2 * u)) * 100).toFixed(2)
}

export interface ProtectionInput {
  powerKw: number
  phases: PhaseCount
  cos: number
  lengthM: number
  category: string
  isWet: boolean
  isOutdoor: boolean
  hasMotor: boolean
  breakerOverride?: number
  cableOverride?: number
}

export interface ProtectionResult {
  current: number
  breaker: number
  cable: number
  curve: BreakerCurve
  needsRcd: boolean
  diffMa: 30
  drop: number
  dropLimit: number
}

export function selectProtection(c: ProtectionInput): ProtectionResult {
  const i = lineCurrent(c.powerKw, c.phases, c.cos)
  const breaker = c.breakerOverride ?? nextStd(Math.ceil(i * 1.15), BREAKERS.filter((b) => b >= 6))
  let cable = c.cableOverride ?? CABLES.find((s) => CABLE_AMPACITY[s] >= breaker) ?? 2.5
  if (c.category === 'light' && cable < 1.5) cable = 1.5
  if ((c.category === 'socket' || c.category === 'wet') && cable < 2.5) cable = 2.5
  const curve: BreakerCurve = c.hasMotor ? 'D' : c.category === 'light' ? 'B' : 'C'
  const needsRcd = c.isWet || c.isOutdoor || ['ev', 'socket'].includes(c.category)
  return {
    current: +i.toFixed(1),
    breaker,
    cable,
    curve,
    needsRcd,
    diffMa: 30,
    drop: voltageDrop(i, cable, c.lengthM, c.phases),
    dropLimit: c.category === 'light' ? 3 : 5,
  }
}

/** Перекос фаз, %: (max − min)/avg × 100 */
export function phaseImbalance(load: Record<'L1' | 'L2' | 'L3', number>): number {
  const v = Object.values(load)
  const avg = v.reduce((a, b) => a + b, 0) / 3
  return avg > 0 ? +(((Math.max(...v) - Math.min(...v)) / avg) * 100).toFixed(1) : 0
}

/** Длина трассы из геометрии помещения, м */
export function routeLength(r: { distance: number; perimeter: number; height: number }, cat: string): number {
  const k = cat === 'light' ? 0.3 : cat === 'socket' ? 0.45 : 0.2
  return Math.round(r.distance + r.perimeter * k + (cat === 'light' ? r.height * 2 : r.height))
}
