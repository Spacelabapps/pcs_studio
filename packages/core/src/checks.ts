import type { ModelDerived, ProjectModel } from './model'

export type CheckSeverity = 'error' | 'warn' | 'info'

export interface CheckIssue {
  code: string
  severity: CheckSeverity
  message: string
  circuitId?: string
}

const SEVERITY_RANK: Record<CheckSeverity, number> = { info: 0, warn: 1, error: 2 }

/** Проверки модели: падение напряжения, перекос фаз, состав щита */
export function runChecks(model: ProjectModel, derived: ModelDerived): CheckIssue[] {
  const issues: CheckIssue[] = []

  for (const c of derived.circuits) {
    if (c.drop > c.dropLimit) {
      issues.push({
        code: 'VOLTAGE_DROP',
        severity: 'warn',
        message: `${c.name}: падение напряжения ${c.drop}% > ${c.dropLimit}%`,
        circuitId: c.id,
      })
    }
    if (c.current > c.breaker) {
      issues.push({
        code: 'BREAKER_UNDERSIZED',
        severity: 'error',
        message: `${c.name}: ток ${c.current} А больше номинала автомата ${c.breaker} А`,
        circuitId: c.id,
      })
    }
    if (c.needsRcd && !model.devices.some((d) => d.kind === 'rcd' || d.kind === 'rcbo')) {
      issues.push({
        code: 'RCD_MISSING',
        severity: 'error',
        message: `${c.name}: требуется УЗО/АВДТ, в щите не найден`,
        circuitId: c.id,
      })
    }
  }

  if (derived.imbalancePct > 15) {
    issues.push({
      code: 'PHASE_IMBALANCE',
      severity: 'warn',
      message: `Перекос фаз ${derived.imbalancePct}% превышает 15%`,
    })
  }
  if (model.circuits.length === 0) {
    issues.push({ code: 'NO_CIRCUITS', severity: 'info', message: 'Группы не заданы — сгенерируйте их из объекта' })
  }
  if (model.devices.some((d) => d.state === 'tripped')) {
    issues.push({ code: 'DEVICE_TRIPPED', severity: 'warn', message: 'В щите есть отключённые аппараты — запустите симулятор' })
  }

  return issues.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
}

export function maxSeverity(issues: readonly CheckIssue[]): CheckSeverity | null {
  if (issues.length === 0) return null
  return issues.reduce<CheckSeverity>(
    (acc, i) => (SEVERITY_RANK[i.severity] > SEVERITY_RANK[acc] ? i.severity : acc),
    'info',
  )
}
