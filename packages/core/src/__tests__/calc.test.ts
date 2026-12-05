import { describe, expect, it } from 'vitest'
import { phaseImbalance, selectProtection, voltageDrop } from '../calc'

describe('selectProtection', () => {
  it('освещение 0.6 кВт → B6, 1.5 мм²', () => {
    const p = selectProtection({
      powerKw: 0.6,
      phases: 1,
      cos: 0.95,
      lengthM: 18,
      category: 'light',
      isWet: false,
      isOutdoor: false,
      hasMotor: false,
    })
    expect(p.breaker).toBe(6)
    expect(p.cable).toBe(1.5)
    expect(p.curve).toBe('B')
    expect(p.needsRcd).toBe(false)
  })

  it('зарядка EV 7 кВт 3ф → дифзащита обязательна', () => {
    const p = selectProtection({
      powerKw: 7,
      phases: 3,
      cos: 0.95,
      lengthM: 32,
      category: 'ev',
      isWet: false,
      isOutdoor: true,
      hasMotor: false,
    })
    expect(p.needsRcd).toBe(true)
    expect(p.diffMa).toBe(30)
  })

  it('двигатель → характеристика D', () => {
    const p = selectProtection({
      powerKw: 5.5,
      phases: 3,
      cos: 0.85,
      lengthM: 25,
      category: 'motor',
      isWet: false,
      isOutdoor: false,
      hasMotor: true,
    })
    expect(p.curve).toBe('D')
  })
})

describe('voltageDrop', () => {
  it('однофазная линия 16 А, 2.5 мм², 30 м ≈ 2.9%', () => {
    expect(voltageDrop(16, 2.5, 30, 1)).toBeCloseTo(2.92, 1)
  })
  it('трёхфазная даёт меньшее падение при равных условиях', () => {
    expect(voltageDrop(16, 2.5, 30, 3)).toBeLessThan(voltageDrop(16, 2.5, 30, 1))
  })
})

describe('phaseImbalance', () => {
  it('равномерная нагрузка → 0%', () => {
    expect(phaseImbalance({ L1: 5, L2: 5, L3: 5 })).toBe(0)
  })
  it('перекос выше 15% детектируется', () => {
    expect(phaseImbalance({ L1: 9, L2: 3, L3: 3 })).toBeGreaterThan(15)
  })
})
