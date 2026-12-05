import type { FaultKind } from '@nocturne/core'
import { create } from 'zustand'

export interface PanelLogEntry {
  id: number
  text: string
  tone: 'ok' | 'warn' | 'err' | 'info'
}

export interface PanelSimState {
  tripped: Set<string>
  off: Set<string>
  voltageV: number
  timerActive: boolean
  contactorClosed: boolean
  energyKwh: number
  fault: FaultKind | null
  faultT: number
  log: PanelLogEntry[]
  toggleLever: (id: string) => void
  trip: (id: string) => void
  resetTrip: (id: string) => void
  testRcd: (id: string) => void
  resetAll: () => void
  setVoltage: (voltageV: number) => void
  toggleTimer: () => void
  toggleContactor: () => void
  startFault: (fault: FaultKind) => void
  stopFault: () => void
  advance: (dt: number) => void
  addEnergy: (kw: number, seconds: number) => void
  pushLog: (text: string, tone?: PanelLogEntry['tone']) => void
}

let logId = 0

/** Стенд щита: тумблеры, аварии, счётчик — живёт отдельно от модели и не пишется в БД */
export const usePanelSim = create<PanelSimState>((set) => ({
  tripped: new Set<string>(),
  off: new Set<string>(),
  voltageV: 230,
  timerActive: true,
  contactorClosed: true,
  energyKwh: 128.4,
  fault: null,
  faultT: 0,
  log: [{ id: logId++, text: 'Щит запитан. Автоматика и контрольные элементы активны.', tone: 'info' }],

  toggleLever: (id) =>
    set((state) => {
      const off = new Set(state.off)
      if (off.has(id)) off.delete(id)
      else off.add(id)
      return { off }
    }),

  trip: (id) =>
    set((state) => {
      const tripped = new Set(state.tripped)
      tripped.add(id)
      return { tripped, fault: null, faultT: 0 }
    }),

  resetTrip: (id) =>
    set((state) => {
      const tripped = new Set(state.tripped)
      tripped.delete(id)
      return { tripped, fault: null, faultT: 0 }
    }),

  testRcd: (id) =>
    set((state) => {
      const tripped = new Set(state.tripped)
      tripped.add(id)
      return { tripped }
    }),

  resetAll: () => set({ tripped: new Set<string>(), off: new Set<string>(), fault: null, faultT: 0 }),

  setVoltage: (voltageV) => set({ voltageV }),
  toggleTimer: () => set((state) => ({ timerActive: !state.timerActive })),
  toggleContactor: () => set((state) => ({ contactorClosed: !state.contactorClosed })),

  startFault: (fault) => set({ fault, faultT: 0 }),
  stopFault: () => set({ fault: null, faultT: 0 }),
  advance: (dt) => set((state) => (state.fault === null ? {} : { faultT: state.faultT + dt })),

  addEnergy: (kw, seconds) =>
    set((state) => ({ energyKwh: +(state.energyKwh + (kw / 3600) * seconds).toFixed(2) })),

  pushLog: (text, tone = 'info') =>
    set((state) => ({ log: [{ id: logId++, text, tone }, ...state.log].slice(0, 60) })),
}))
