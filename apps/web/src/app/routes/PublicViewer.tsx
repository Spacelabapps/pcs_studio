import { Button, Hint, Panel, Tag } from '@nocturne/ui'
import { Link, useParams } from 'react-router-dom'

export function PublicViewer() {
  const { token } = useParams<{ token: string }>()

  return (
    <div className="wrap pad">
      <Panel title="Публичный просмотр" subtitle="share_links" actions={<Tag tone="info">read-only</Tag>}>
        <Hint>
          Ссылка <b>share/{token}</b> откроет проект в режиме чтения после применения миграций и RPC project-share.
          Сейчас доступны только внутренние маршруты студии.
        </Hint>
        <div className="acts" style={{ marginTop: 16 }}>
          <Link to="/">
            <Button variant="ghost">На главную</Button>
          </Link>
          <Link to="/app">
            <Button>Открыть студию</Button>
          </Link>
        </div>
      </Panel>
    </div>
  )
}
