import type { PanelDerived, PanelModule, PanelWire, PlacedSticker } from '@nocturne/core'
import { DEVICE_KIND_META, WIRE_NET_META } from '@nocturne/core'
import { Panel, Tag } from '@nocturne/ui'
import { formatMoney } from '@/shared/lib/format'

export interface InspectorSidebarProps {
  panel: PanelDerived
  selected: PanelModule | null
  selectedSticker: PlacedSticker | null
  voltageV: number
  timerActive: boolean
  contactorClosed: boolean
  onToggleLever: (id: string) => void
  onTestRcd: (id: string) => void
  onResetTrip: (id: string) => void
  onMove: (id: string, dir: 'l' | 'r' | 'u' | 'd') => void
  onDismantleModule: (id: string) => void
  onDismantleWire: (wire: PanelWire) => void
  onUpdateSticker: (id: string, patch: Partial<PlacedSticker>) => void
  onDeleteSticker: (id: string) => void
  onSetVoltage: (voltageV: number) => void
  onToggleTimer: () => void
  onToggleContactor: () => void
}

const SWATCHES = ['#FF6B2C', '#4FBF8B', '#38BDF8', '#FACC15', '#FF5A46', '#B98CFF', '#22C55E', '#EDF0F3']

export function InspectorSidebar(props: InspectorSidebarProps) {
  const { panel, selected, selectedSticker } = props
  const attachedWires = selected
    ? panel.wires.filter((wire) => wire.fromDev === selected.id || wire.toDev === selected.id)
    : []
  const maxPhase = Math.max(panel.phaseLoadKw.L1, panel.phaseLoadKw.L2, panel.phaseLoadKw.L3, 1)

  return (
    <div className="cad-insp">
      {selectedSticker && (
        <Panel
          title="Стикер"
          subtitle={selectedSticker.category === 'brand' ? 'бренд' : selectedSticker.category === 'consumer' ? 'потребитель' : 'спецзнак'}
        >
          <div className="stack">
            <input
              type="text"
              value={selectedSticker.title}
              maxLength={24}
              onChange={(event) => props.onUpdateSticker(selectedSticker.id, { title: event.target.value })}
            />
            <input
              type="text"
              value={selectedSticker.subtitle ?? ''}
              maxLength={28}
              placeholder="Подпись"
              onChange={(event) => props.onUpdateSticker(selectedSticker.id, { subtitle: event.target.value })}
            />
            <label className="fl" htmlFor="sticker-scale">
              Масштаб {Math.round(selectedSticker.scale * 100)}%
            </label>
            <input
              id="sticker-scale"
              type="range"
              min={0.7}
              max={1.6}
              step={0.05}
              value={selectedSticker.scale}
              onChange={(event) => props.onUpdateSticker(selectedSticker.id, { scale: Number(event.target.value) })}
            />
            <div className="cad-chiprow">
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={hex}
                  onClick={() => props.onUpdateSticker(selectedSticker.id, { color: hex })}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    backgroundColor: hex,
                    border: selectedSticker.color === hex ? '2px solid #fff' : '1px solid var(--line)',
                  }}
                />
              ))}
            </div>
            <div className="cad-acts">
              <button
                type="button"
                className="chip"
                onClick={() => props.onUpdateSticker(selectedSticker.id, { onCover: !selectedSticker.onCover })}
              >
                {selectedSticker.onCover ? 'Слой: пластрон' : 'Слой: корпус'}
              </button>
              <button type="button" className="btn btn--dan btn--sm" onClick={() => props.onDeleteSticker(selectedSticker.id)}>
                Удалить
              </button>
            </div>
          </div>
        </Panel>
      )}


      <Panel
        title="Инспектор аппарата"
        subtitle={selected ? DEVICE_KIND_META[selected.kind].short : 'не выбран'}
        actions={
          selected ? (
            <Tag tone={selected.state === 'tripped' ? 'err' : selected.energized ? 'ok' : 'default'}>
              {selected.state === 'tripped' ? 'авария' : selected.energized ? 'под напр.' : 'обесточен'}
            </Tag>
          ) : undefined
        }
      >
        {!selected ? (
          <p className="sm">Кликните модуль или стикер на схеме: тумблер, тест УЗО, перенос по рейкам, демонтаж провода и аппарата.</p>
        ) : (
          <div className="stack">
            <div>
              <div style={{ fontWeight: 600 }}>
                {selected.tag} · {selected.name}
              </div>
              <div className="xs mono">
                {selected.article} · {selected.rating}
              </div>
            </div>
            <dl className="cad-kv">
              <dt>Габарит</dt>
              <dd>
                {selected.modules} мод. ({selected.poles})
              </dd>
              <dt>Ток / мощность</dt>
              <dd>
                {selected.activeLoadA} А · {selected.activeLoadKw} кВт
              </dd>
              <dt>Цена</dt>
              <dd>{formatMoney(selected.price)}</dd>
            </dl>
            <div className="cad-mv">
              <button type="button" title="Влево" onClick={() => props.onMove(selected.id, 'l')}>
                ←
              </button>
              <button type="button" title="Вправо" onClick={() => props.onMove(selected.id, 'r')}>
                →
              </button>
              <button type="button" title="Выше" onClick={() => props.onMove(selected.id, 'u')}>
                ↑
              </button>
              <button type="button" title="Ниже" onClick={() => props.onMove(selected.id, 'd')}>
                ↓
              </button>
            </div>
            <div className="cad-acts">
              {selected.kind !== 'blank' && (
                <button
                  type="button"
                  className="btn btn--gh btn--sm"
                  onClick={() => (selected.state === 'tripped' ? props.onResetTrip(selected.id) : props.onToggleLever(selected.id))}
                >
                  {selected.state === 'tripped' ? 'Взвести' : selected.state === 'on' ? 'Отключить' : 'Включить'}
                </button>
              )}
              {selected.testable && (
                <button type="button" className="btn btn--ok btn--sm" onClick={() => props.onTestRcd(selected.id)}>
                  Тест T
                </button>
              )}
              <button type="button" className="btn btn--dan btn--sm" onClick={() => props.onDismantleModule(selected.id)}>
                Снять
              </button>
            </div>

            {attachedWires.length > 0 && (
              <div>
                <div className="cad-sec" style={{ marginBottom: 6 }}>
                  Провода <b>{attachedWires.length}</b>
                </div>
                <div className="cad-wires">
                  {attachedWires.map((wire) => (
                    <div key={wire.id} className="cad-wire">
                      <span>
                        <i style={{ backgroundColor: WIRE_NET_META[wire.color]?.color ?? '#FF6B2C' }} />
                        {wire.label || wire.color}
                      </span>
                      <button type="button" onClick={() => props.onDismantleWire(wire)}>
                        снять
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Panel>

      <Panel title="Автоматика щита" subtitle="live">
        <div className="stack">
          <div>
            <div className="row-between" style={{ fontSize: 11.5 }}>
              <span>Напряжение сети (РН)</span>
              <span className="mono" style={{ color: props.voltageV > 255 || props.voltageV < 170 ? 'var(--err)' : 'var(--ok)' }}>
                {props.voltageV} В
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={280}
              step={2}
              value={props.voltageV}
              onChange={(event) => props.onSetVoltage(Number(event.target.value))}
            />
            <div className="cad-chiprow" style={{ marginTop: 4 }}>
              <button type="button" className="cad-chip" onClick={() => props.onSetVoltage(158)}>
                158 В
              </button>
              <button type="button" className="cad-chip" onClick={() => props.onSetVoltage(230)}>
                230 В
              </button>
              <button type="button" className="cad-chip" onClick={() => props.onSetVoltage(268)}>
                268 В
              </button>
            </div>
          </div>
          <div className="cad-acts">
            <button
              type="button"
              className={`btn btn--sm ${props.timerActive ? 'btn--ok' : 'btn--gh'}`}
              onClick={props.onToggleTimer}
            >
              Таймер: {props.timerActive ? 'ВКЛ' : 'ВЫКЛ'}
            </button>
            <button
              type="button"
              className={`btn btn--sm ${props.contactorClosed ? 'btn--ok' : 'btn--gh'}`}
              onClick={props.onToggleContactor}
            >
              КМ1: {props.contactorClosed ? 'ЗАМКН' : 'РАЗОМ'}
            </button>
          </div>
        </div>
      </Panel>

      <Panel title="Нагрузка по фазам" subtitle={`перекос ${panel.imbalancePct}%`}>
        <div className="cad-bars">
          {(['L1', 'L2', 'L3'] as const).map((phase) => (
            <div key={phase} className="cad-bar-row">
              <b>{phase}</b>
              <div className="cad-track">
                <i
                  style={{
                    width: `${(panel.phaseLoadKw[phase] / maxPhase) * 100}%`,
                    backgroundColor: WIRE_NET_META[phase].color,
                  }}
                />
              </div>
              <b>{panel.phaseLoadKw[phase].toFixed(1)} кВт</b>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Проверки щита" subtitle={`${panel.checks.length}`}>
        <div className="stack">
          {panel.checks.slice(0, 5).map((check) => (
            <div key={check.text} className="row-between">
              <span className="sm">{check.text}</span>
              <Tag tone={check.severity === 'err' ? 'err' : check.severity === 'warn' ? 'warn' : 'ok'}>{check.severity}</Tag>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

