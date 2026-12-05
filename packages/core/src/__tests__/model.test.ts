import { describe, expect, it } from 'vitest'
import { buildModel, createDemoModel, createEmptyModel } from '../model'

describe('buildModel', () => {
  it('пустая модель даёт нулевые показатели', () => {
    const d = buildModel(createEmptyModel())
    expect(d.areaM2).toBe(0)
    expect(d.circuits).toHaveLength(0)
    expect(d.installedKw).toBe(0)
  })

  it('демо-модель считает группы и нагрузки', () => {
    const d = buildModel(createDemoModel())
    expect(d.rooms).toBe(2)
    expect(d.circuits).toHaveLength(4)
    expect(d.circuits[0]?.breaker).toBeGreaterThan(0)
    expect(d.calculatedKw).toBeLessThan(d.installedKw)
  })
})
