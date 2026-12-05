import { maxSeverity, runChecks } from '@nocturne/core'
import { Kpi, KpiRow, Panel, Tag } from '@nocturne/ui'
import { useProject } from '@/features/project/store'
import { formatArea, formatKw, formatMeters, formatPercent } from '@/shared/lib/format'

const SEVERITY_TONE = { error: 'err', warn: 'warn', info: 'info' } as const

export function Component() {
  const model = useProject((s) => s.model)
  const derived = useProject((s) => s.derived)
  const issues = runChecks(model, derived)
  const worst = maxSeverity(issues)

  return (
    <>
      <KpiRow>
        <Kpi label="Площадь" value={formatArea(derived.areaM2)} hint={`${derived.rooms} помещений`} />
        <Kpi label="Установленная мощность" value={formatKw(derived.installedKw)} hint={`${derived.consumers} потребителей`} />
        <Kpi label="Кабель" value={formatMeters(derived.cableLengthM)} hint={`${derived.circuits.length} групп`} />
        <Kpi label="Перекос фаз" value={formatPercent(derived.imbalancePct)} hint="порог 15%" />
      </KpiRow>

      <Panel
        title="Проверки модели"
        subtitle={issues.length === 0 ? 'замечаний нет' : `${issues.length} замечаний`}
        actions={
          worst !== null ? (
            <Tag tone={SEVERITY_TONE[worst]}>{worst}</Tag>
          ) : (
            <Tag tone="ok">ok</Tag>
          )
        }
      >
        {issues.length === 0 ? (
          <p className="sm">Модель проходит проверки ядра: падение напряжения, номинал автоматов, наличие УЗО, баланс фаз.</p>
        ) : (
          <div className="stack">
            {issues.map((issue) => (
              <div key={`${issue.code}-${issue.circuitId ?? 'model'}`} className="row-between">
                <span>{issue.message}</span>
                <Tag tone={SEVERITY_TONE[issue.severity]}>{issue.code}</Tag>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </>
  )
}
