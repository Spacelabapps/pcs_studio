export type FaultKind = 'sc' | 'leak' | 'over' | 'nbreak' | 'arc' | 'surge'

export interface SimState {
  t: number
  heat: number
  fault: FaultKind | null
  level: number
  tripped: Set<string>
}

export interface SimContext {
  nominalA: number
  lineA: number
  curve: 'B' | 'C' | 'D'
  hasRcd: boolean
  mainA: number
  groupA: number
}

export interface SimTrip {
  target: 'group' | 'rcd' | 'main' | 'relay'
  ms: number
  reason: string
}

export interface SimStepResult extends SimState {
  current: number
  leakage: number
  trip: SimTrip | null
}


/** Подписи аварий для панели стенда и осциллографа */
export const FAULT_META: readonly { kind: FaultKind; label: string; hint: string; color: string }[] = [
  { kind: 'sc', label: 'КЗ L–N', hint: '10×Iн', color: '#FF5A46' },
  { kind: 'leak', label: 'Утечка', hint: '≥30 мА', color: '#FFB020' },
  { kind: 'over', label: 'Перегруз', hint: '1.45×Iн', color: '#FFA05C' },
  { kind: 'nbreak', label: 'Обрыв N', hint: '>255 В', color: '#B98CFF' },
  { kind: 'arc', label: 'Дуга AFDD', hint: 'искрение', color: '#6FA8FF' },
  { kind: 'surge', label: 'Импульс', hint: '8/20 мкс', color: '#FFB020' },
]

export interface ScopeInput {
  timeDivMs: number
  ampDivA: number
  phase: number
  live: boolean
  currentA: number
  voltageV: number
  leakMa: number
  fault: FaultKind | null
  t: number
  decayed: boolean
}

export interface ScopeFrame {
  current: number[]
  voltage: number[]
  leakage: number[]
  peakA: number
  rmsA: number
  rmsV: number
}

/**
 * Одна развёртка осциллографа — чистая функция без RAF и DOM.
 * 50 Гц: период 20 мс, окно = timeDivMs × 10 клеток.
 */
export function scopeFrame(input: ScopeInput, points = 220): ScopeFrame {
  const { timeDivMs, live, currentA, voltageV, leakMa, fault, decayed } = input
  const ampI = (live ? currentA : 0) * Math.SQRT2
  const ampU = (live ? voltageV : fault === 'nbreak' ? voltageV : 0) * Math.SQRT2
  const cycles = (timeDivMs * 10) / 20
  const current: number[] = []
  const voltage: number[] = []
  const leakage: number[] = []

  for (let i = 0; i < points; i += 1) {
    const angle = (i / points) * Math.PI * 2 * cycles + input.phase
    let currentValue = Math.sin(angle) * ampI
    let voltageValue = Math.sin(angle) * ampU
    const leakValue = Math.sin(angle + 0.4) * leakMa

    if (fault === 'arc' && live) {
      currentValue += (Math.sin(angle * 7) * 0.42 + (Math.random() - 0.5) * 0.65) * Math.max(4, ampI)
    }
    if (fault === 'surge' && i > 75 && i < 95) {
      const spike = Math.exp(-(i - 75) / 4)
      currentValue += Math.max(30, ampI) * 2.4 * spike
      voltageValue += 320 * spike
    }
    if (decayed) {
      const decay = Math.max(0, 1 - input.t / 240)
      currentValue *= decay
      voltageValue *= decay
    }

    current.push(currentValue)
    voltage.push(voltageValue)
    leakage.push(leakValue)
  }

  return {
    current,
    voltage,
    leakage,
    peakA: Math.max(0, ...current.map((v) => Math.abs(v))),
    rmsA: live ? currentA : 0,
    rmsV: live ? voltageV : 0,
  }
}


/** Начальное состояние стенда */
export function createSimState(): SimState {
  return { t: 0, heat: 0, fault: null, level: 1, tripped: new Set<string>() }
}

/** Детерминированный шаг симулятора — без RAF, чистая функция */
export function stepSim(s: SimState, dt: number, ctx: SimContext): SimStepResult {
  const magneticFactor = ctx.curve === 'B' ? 4 : ctx.curve === 'C' ? 7 : 12
  let current = ctx.lineA
  let leakage = 0
  switch (s.fault) {
    case 'sc':
      current = (ctx.nominalA * 10 * s.level) / 3
      break
    case 'over':
      current = ctx.nominalA * 1.45
      break
    case 'leak':
      leakage = 30 * s.level
      break
    case 'nbreak':
      current = ctx.lineA * 1.3
      break
  }
  const heat = Math.max(0, Math.min(1.4, s.heat + (current > ctx.nominalA ? dt * 0.00022 * (current / ctx.nominalA) : -dt * 0.00015)))

  let trip: SimTrip | null = null
  if (s.fault === 'sc' && current > ctx.nominalA * magneticFactor && s.t > 18) {
    const selective = ctx.mainA / ctx.groupA >= 1.6
    trip = {
      target: selective ? 'group' : 'main',
      ms: 8 + (s.t % 6),
      reason: `электромагнитный расцепитель, ${Math.round(current)} А`,
    }
  } else if (s.fault === 'leak' && leakage >= 30 && s.t > 26) {
    trip = ctx.hasRcd ? { target: 'rcd', ms: 18 + (s.t % 14), reason: `дифток ${leakage} мА` } : null
  } else if (s.fault === 'over' && heat >= 1) {
    trip = { target: 'group', ms: s.t, reason: 'тепловой расцепитель 1.45×Iн' }
  }
  return { ...s, t: s.t + dt, heat, current, leakage, trip }
}
