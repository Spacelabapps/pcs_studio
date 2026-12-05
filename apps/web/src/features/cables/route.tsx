import { buildPanel } from '@nocturne/core'
import { EmptyState, Kpi, KpiRow, Panel, Tag } from '@nocturne/ui'
import { useMemo } from 'react'
import { useProject } from '@/features/project/store'
import { formatMoney } from '@/shared/lib/format'

export function Component() {
  const model = useProject((state) => state.model)
  const derived = useProject((state) => state.derived)
  const panel = useMemo(() => buildPanel(model, derived), [model, derived])

  return (
    <>
      <KpiRow>
        <Kpi label="Кабель" value={`${panel.cableTotalM} м`} hint={`${panel.cableJournal.length} линий`} />
        <Kpi label="Труба / лоток" value={`${panel.pipeTotalM} м`} hint="гофра и ПНД" />
        <Kpi label="Материалы щита" value={formatMoney(panel.bomTotal)} hint={`${panel.bom.length} позиций`} />
        <Kpi
          label="Итого по проекту"
          value={formatMoney(panel.grandTotal)}
          hint={`работы ${formatMoney(panel.installWork)} · ПНР ${formatMoney(panel.commission)}`}
        />
      </KpiRow>

      <Panel title="Кабельный журнал" subtitle="трассы · сечения · ΔU">
        {panel.cableJournal.length === 0 ? (
          <EmptyState title="Журнал пуст" description="Кабели рассчитываются вместе с группами проекта." />
        ) : (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Аппарат</th>
                  <th>Линия</th>
                  <th>Помещение</th>
                  <th>Марка</th>
                  <th>Длина</th>
                  <th>С запасом</th>
                  <th>Трасса</th>
                  <th>ΔU</th>
                  <th>Стоимость</th>
                </tr>
              </thead>
              <tbody>
                {panel.cableJournal.map((row) => (
                  <tr key={row.circuitId}>
                    <td>
                      <Tag tone="or">{row.tag}</Tag>
                    </td>
                    <td>{row.name}</td>
                    <td>{row.room}</td>
                    <td className="mono">{row.mark}</td>
                    <td className="mono">{row.lengthM} м</td>
                    <td className="mono">{row.totalM} м</td>
                    <td className="sm">
                      {row.pipe}
                    </td>
                    <td>
                      <Tag tone={row.dropPct > 5 ? 'warn' : 'ok'}>{row.dropPct}%</Tag>
                    </td>
                    <td className="mono">{formatMoney(row.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Смета щита (BOM)" subtitle={`корпус ${panel.enclosureModules} мод. · ${panel.railRows} рейки`}>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Артикул</th>
                <th>Наименование</th>
                <th>Кол-во</th>
                <th>Цена</th>
                <th>Сумма</th>
              </tr>
            </thead>
            <tbody>
              {panel.bom.map((line) => (
                <tr key={`${line.article}-${line.name}`}>
                  <td className="mono">{line.article}</td>
                  <td>{line.name}</td>
                  <td className="mono">{line.qty}</td>
                  <td className="mono">{formatMoney(line.price)}</td>
                  <td className="mono">{formatMoney(line.price * line.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="tot">
          <span className="sm">Материалы щита</span>
          <b className="mono">{formatMoney(panel.bomTotal)}</b>
        </div>
      </Panel>
    </>
  )
}
