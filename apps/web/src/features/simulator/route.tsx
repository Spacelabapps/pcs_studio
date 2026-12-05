import { FAULT_META, buildPanel, type FaultKind } from '@nocturne/core'
import { Button, Kpi, KpiRow, Panel, Tag } from '@nocturne/ui'
import { useMemo, useState } from 'react'
import { useProject } from '@/features/project/store'
import { usePanelSim } from '@/features/panel/usePanelSim'
import { Oscilloscope } from '@/features/panel/Oscilloscope'

const LEVELS = [1, 2, 3] as const

export function Component() {
  const model = useProject((state) => state.model)
  const derived = useProject((state) => state.derived)

  const tripped = usePanelSim((state) => state.tripped)
  const off = usePanelSim((state) => state.off)
  const voltageV = usePanelSim((state) => state.voltageV)
  const timerActive = usePanelSim((state) => state.timerActive)
  const contactorClosed = usePanelSim((state) => state.contactorClosed)
  const fault = usePanelSim((state) => state.fault)
  const faultT = usePanelSim((state) => state.faultT)
  const log = usePanelSim((state) => state.log)
  const resetAll = usePanelSim((state) => state.resetAll)
  const startFault = usePanelSim((state) => state.startFault)
  const pushLog = usePanelSim((state) => state.pushLog)

  const [level, setLevel] = useState<(typeof LEVELS)[number]>(3)

  const panel = useMemo(
    () => buildPanel(model, derived, { tripped, off, voltageV, timerActive, contactorClosed }),
    [model, derived, tripped, off, voltageV, timerActive, contactorClosed],
  )

  const target = panel.modules.find((module) => module.circuitId !== null) ?? panel.modules[0]
  const current = tripped.size > 0 ? 0 : (target?.activeLoadA ?? 0)

  function run(kind: FaultKind) {
    resetAll()
    startFault(kind)
    pushLog(`Стенд: подана авария ${kind.toUpperCase()} (уровень ${level})`, 'warn')
  }

  function testAllRcd() {
    const groups = panel.modules.filter((module) => module.testable)
    if (groups.length === 0) {
      pushLog('В щите нет УЗО/АВДТ для теста', 'err')
      return
    }
    for (const group of groups) usePanelSim.getState().testRcd(group.id)
    pushLog(`Протестировано ${groups.length} устройств защитного отключения`, 'ok')
  }

  return (
    <>
      <KpiRow>
        <Kpi label="Цель испытаний" value={target?.tag ?? '—'} hint={target?.name ?? 'нет аппаратов'} />
        <Kpi label="Уставка" value={`${target?.amps ?? 16} А`} hint={`кривая ${derived.circuits[0]?.curve ?? 'C'}`} />
        <Kpi label="Сработало защит" value={`${tripped.size}`} hint={fault ? `авария ${fault}` : 'аварий нет'} />
        <Kpi label="Напряжение сети" value={`${voltageV} В`} hint={timerActive ? 'таймер активен' : 'таймер выкл.'} />
      </KpiRow>

      <Oscilloscope
        voltageV={voltageV}
        currentA={current}
        leakMa={fault === 'leak' ? 30 * level : 0}
        live={panel.busEnergized}
        fault={fault}
        tripped={tripped.size > 0}
        timeMs={faultT}
      />

      <Panel
        title="Стенд испытаний защит"
        subtitle="аварии · срабатывание · селективность"
        actions={
          <div className="acts">
            <Button variant="ghost" size="sm" onClick={() => resetAll()}>
              Сбросить
            </Button>
            <Button variant="ok" size="sm" onClick={testAllRcd}>
              Тест всех УЗО
            </Button>
          </div>
        }
      >
        <div className="acts" style={{ marginBottom: 12 }}>
          {FAULT_META.map((item) => (
            <Button key={item.kind} variant={fault === item.kind ? 'danger' : 'ghost'} size="sm" onClick={() => run(item.kind)}>
              {item.label} · {item.hint}
            </Button>
          ))}
        </div>
        <div className="cad-chiprow" style={{ marginBottom: 14 }}>
          {LEVELS.map((value) => (
            <button key={value} type="button" className={`cad-chip${level === value ? ' on' : ''}`} onClick={() => setLevel(value)}>
              уровень ×{value}
            </button>
          ))}
        </div>

        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Аппарат</th>
                <th>Тип</th>
                <th>Уставка</th>
                <th>Состояние</th>
                <th>Нагрузка</th>
              </tr>
            </thead>
            <tbody>
              {panel.modules.map((module) => (
                <tr key={module.id}>
                  <td>{module.tag}</td>
                  <td className="mono">{module.kind}</td>
                  <td className="mono">{module.rating}</td>
                  <td>
                    <Tag tone={module.state === 'tripped' ? 'err' : module.state === 'off' ? 'warn' : module.energized ? 'ok' : 'default'}>
                      {module.state === 'tripped' ? 'сработал' : module.state === 'off' ? 'отключен' : module.energized ? 'под напр.' : 'обесточен'}
                    </Tag>
                  </td>
                  <td className="mono">
                    {module.activeLoadA} А · {module.activeLoadKw} кВт
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Журнал испытаний" subtitle={`${log.length} записей`}>
        <div className="stack" style={{ maxHeight: 220, overflow: 'auto' }}>
          {log.map((entry) => (
            <div key={entry.id} className="row-between">
              <span className="sm">{entry.text}</span>
              <Tag tone={entry.tone === 'err' ? 'err' : entry.tone === 'warn' ? 'warn' : entry.tone === 'ok' ? 'ok' : 'default'}>
                {entry.tone}
              </Tag>
            </div>
          ))}
        </div>
      </Panel>
    </>
  )
}
