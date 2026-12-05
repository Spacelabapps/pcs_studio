import { NavLink, useParams } from 'react-router-dom'
import { PROJECT_TABS } from './project-tabs'

export function ProjectTabs() {
  const { projectId } = useParams<{ projectId: string }>()

  return (
    <nav className="nav" aria-label="Разделы проекта">
      {PROJECT_TABS.map((tab) => (
        <NavLink
          key={tab.id}
          to={`/app/p/${projectId ?? ''}/${tab.id}`}
          className={({ isActive }) => `tab${isActive ? ' on' : ''}`}
        >
          {tab.label}
          <span className="num">{tab.num}</span>
        </NavLink>
      ))}
    </nav>
  )
}
