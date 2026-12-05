import { createDemoModel } from '@nocturne/core'
import type { ProjectRow } from '@nocturne/schema'
import { Button, EmptyState, Hint, Panel, Tag } from '@nocturne/ui'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createProject, fetchProjects } from '@/entities/projects/api'
import { toSnapshot } from '@/features/project/persist'
import { useProject } from '@/features/project/store'
import { isSupabaseConfigured } from '@/shared/lib/supabase'

export function ProjectsList() {
  const navigate = useNavigate()
  const currentModel = useProject((s) => s.model)
  const [projects, setProjects] = useState<ProjectRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    fetchProjects()
      .then((rows) => {
        if (!cancelled) setProjects(rows)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(String(e))
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function openNewProject() {
    if (isSupabaseConfigured) {
      try {
        const draft = createDemoModel('draft')
        const row = await createProject(draft.params.name, toSnapshot(draft))
        if (row) {
          navigate(`/app/p/${row.id}/object`)
          return
        }
      } catch (e: unknown) {
        setError(String(e))
      }
    }
    const id = crypto.randomUUID()
    navigate(`/app/p/${id}/object`)
  }

  return (
    <div className="wrap pad">
      <div className="row-between" style={{ marginBottom: 18 }}>
        <div>
          <span className="eyeb">Проекты организации</span>
          <h1 className="dsp" style={{ marginTop: 10 }}>
            Мои объекты
          </h1>
        </div>
        <Button onClick={openNewProject}>Новый проект</Button>
      </div>

      {error !== null && <Hint tone="warn">{error}</Hint>}

      <Panel title="Список проектов" subtitle={isSupabaseConfigured ? 'из Supabase' : 'локальный режим'}>
        {projects.length === 0 ? (
          <EmptyState
            title="Пока нет сохранённых проектов"
            description="Создайте новый объект — он откроется с демо-моделью до подключения БД."
            action={<Button onClick={openNewProject}>Создать проект</Button>}
          />
        ) : (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Статус</th>
                  <th>Ревизия</th>
                  <th>Обновлён</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} onClick={() => navigate(`/app/p/${p.id}/object`)} style={{ cursor: 'pointer' }}>
                    <td>{p.name}</td>
                    <td>
                      <Tag tone="info">{p.status}</Tag>
                    </td>
                    <td className="mono">r{p.revision}</td>
                    <td className="sm">{new Date(p.updated_at).toLocaleString('ru-RU')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="sm" style={{ marginTop: 14 }}>
        Текущий черновик: «{currentModel.params.name}» · предлагается демо-модель до применения миграций.
      </p>
    </div>
  )
}
