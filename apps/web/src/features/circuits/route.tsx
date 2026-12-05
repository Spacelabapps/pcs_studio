import { EmptyState, Panel, Tag } from '@nocturne/ui'
import { useProject } from '@/features/project/store'
import { formatKw, formatPercent } from '@/shared/lib/format'

export function Component() {
  const circuits = useProject((s) => s.derived.circuits)
  const modelCircuits = useProject((s) => s.model.circuits)
  const powerById = new Map(modelCircuits.map((c) => [c.id, c.powerKw]))

  return (
    <Panel title="Группы" subtitle="автомат · кабель · ΔU">
      {circuits.length === 0 ? (
        <EmptyState title="Группы не созданы" description="Сгенерируйте группы из объекта или добавьте вручную." />
      ) : (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Группа</th>
                <th>Фаза</th>
                <th>P, кВт</th>
                <th>I, А</th>
                <th>Автомат</th>
                <th>Кабель</th>
                <th>Кривая</th>
                <th>ΔU</th>
                <th>УЗО</th>
              </tr>
            </thead>
            <tbody>
              {circuits.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>
                    <Tag tone="or">{c.phase}</Tag>
                  </td>
                  <td className="mono">{formatKw(powerById.get(c.id) ?? 0)}</td>
                  <td className="mono">{c.current} А</td>
                  <td>
                    <Tag>{c.breaker} А</Tag>
                  </td>
                  <td className="mono">{c.cable} мм²</td>
                  <td className="mono">{c.curve}</td>
                  <td>
                    <Tag tone={c.drop > c.dropLimit ? 'warn' : 'ok'}>
                      {formatPercent(c.drop)} / {formatPercent(c.dropLimit)}
                    </Tag>
                  </td>
                  <td>{c.needsRcd ? <Tag tone="info">{c.diffMa} мА</Tag> : <span className="xs">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}
