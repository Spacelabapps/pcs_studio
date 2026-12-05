/** Цвета проводников — совпадают с легендой шаблона ui_template.html */
export const WIRE_COLORS = {
  L1: '#8B5A2B',
  L2: '#1A1A1A',
  L3: '#8A9199',
  N: '#3B82F6',
  PE: '#9ACD32',
} as const

export type WirePhase = keyof typeof WIRE_COLORS

export interface WireRun {
  from: string
  to: string
  phase: WirePhase
  sectionMm2: number
  lengthMm: number
}

export interface RailModule {
  id: string
  slot: number
  modules: number
}

/**
 * Оценка длины перемычек между аппаратами на рейке.
 * Используется клиентом для отрисовки и сервером для сметы.
 */
export function estimateRailWiring(modules: readonly RailModule[], slotPx = 26, railGapMm = 24): WireRun[] {
  const sorted = [...modules].sort((a, b) => a.slot - b.slot)
  const phases: WirePhase[] = ['L1', 'L2', 'L3']
  const runs: WireRun[] = []

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]
    const cur = sorted[i]
    const gapUnits = Math.max(0, cur.slot - (prev.slot + prev.modules))
    const lengthMm = Math.max(railGapMm, 12 * (gapUnits + 1)) + slotPx
    runs.push({
      from: prev.id,
      to: cur.id,
      phase: phases[i % phases.length],
      sectionMm2: 4,
      lengthMm,
    })
  }
  return runs
}

export function totalWireLengthMm(runs: readonly WireRun[]): number {
  return runs.reduce((a, r) => a + r.lengthMm, 0)
}
