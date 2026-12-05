import type { PanelDerived, ProjectModel } from '@nocturne/core'
import { Button, Panel, Tag } from '@nocturne/ui'
import { useMemo } from 'react'

export interface ConsumersDrawerProps {
  model: ProjectModel
  panel: PanelDerived
  onSelectDevice: (id: string) => void
  onClose: () => void
}

interface ConsumerRow {
  room: string
  name: string
  qty: number
  totalKw: number
  phases: number
  category: string
  deviceTag: string
  deviceId: string | null
  cable: string
  energized: boolean
}

/** Ведомость потребителей проекта с привязкой к аппаратам щита и кабелям */
export function ConsumersDrawer({ model, panel, onSelectDevice, onClose }: ConsumersDrawerProps) {
  const rows = useMemo<ConsumerRow[]>(() => {
    const out: ConsumerRow[] = []
    for (const consumer of model.consumers) {
      const room = model.rooms.find((r) => r.id === consumer.roomId)
      const circuit = model.circuits.find((c) => c.roomId === consumer.roomId && c.category === consumer.category)
      const device = circuit ? panel.modules.find((m) => m.circuitId === circuit.id) : undefined
      const cable = circuit ? panel.cableJournal.find((row) => row.circuitId === circuit.id) : undefined
      out.push({
        room: room?.name ?? '—',
        name: consumer.name,
        qty: consumer.qty,
        totalKw: +(consumer.powerKw * consumer.qty).toFixed(2),
        phases: consumer.phases,
        category: consumer.category,
        deviceTag: device?.tag ?? '—',
        deviceId: device?.id ?? null,
        cable: cable?.mark ?? '—',
        energized: device?.energized ?? false,
      })
    }
    return out
  }, [model.consumers, model.rooms, model.circuits, panel.modules, panel.cableJournal])

  const totalUnits = rows.reduce((sum, row) => sum + row.qty, 0)
  const totalKw = rows.reduce((sum, row) => sum + row.totalKw, 0)
  const activeKw = rows.filter((row) => row.energized).reduce((sum, row) => sum + row.totalKw, 0)

  function exportCsv() {
    const header = ['Помещение', 'Потребитель', 'Категория', 'Кол-во', 'P сумм., кВт', 'Фазы', 'Аппарат', 'Кабель', 'Статус']
    const lines = rows.map((row) =>
      [row.room, row.name, row.category, row.qty, row.totalKw, `${row.phases}ф`, row.deviceTag, row.cable, row.energized ? 'запитан' : 'обесточен'].join(';'),
    )
    const csv = '\uFEFF' + [header.join(';'), ...lines].join('\n')
    const link = document.createElement('a')
    link.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`
    link.download = 'nocturne-consumers.csv'
    link.click()
  }

  return (
    <Panel
      title="Потребители проекта"
      subtitle={`${totalUnits} ед. · установлено ${totalKw.toFixed(2)} кВт · активно ${activeKw.toFixed(2)} кВт`}
      actions={
        <div className="acts">
          <Button variant="ghost" size="sm" onClick={exportCsv}>
            Экспорт CSV
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Скрыть
          </Button>
        </div>
      }
    >
      {rows.length === 0 ? (
        <p className="sm">Потребители не заданы — добавьте их во вкладке «Объект».</p>
      ) : (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Помещение</th>
                <th>Потребитель</th>
                <th>Категория</th>
                <th>Кол.</th>
                <th>P, кВт</th>
                <th>Сеть</th>
                <th>Аппарат</th>
                <th>Кабель</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={`${row.name}-${index}`}
                  onClick={() => row.deviceId && onSelectDevice(row.deviceId)}
                  style={{ cursor: row.deviceId ? 'pointer' : 'default' }}
                >
                  <td>{row.room}</td>
                  <td>{row.name}</td>
                  <td className="sm">{row.category}</td>
                  <td className="mono">{row.qty}</td>
                  <td className="mono">{row.totalKw.toFixed(2)}</td>
                  <td className="mono">{row.phases}ф</td>
                  <td>
                    <Tag tone="or">{row.deviceTag}</Tag>
                  </td>
                  <td className="mono">{row.cable}</td>
                  <td>
                    <Tag tone={row.energized ? 'ok' : 'err'}>{row.energized ? 'запитан' : 'обесточен'}</Tag>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}
