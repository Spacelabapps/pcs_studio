import { asUser } from '../_shared/db.ts'

/**
 * Публичные ссылки на проект (share_links, scope = view).
 * TODO после миграций: проверка токена, срока и пароля, выдача снапшота проекта.
 */
Deno.serve(async (req) => {
  const sb = asUser(req)
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return new Response('unauthorized', { status: 401 })

  return Response.json({ error: 'project-share пока не реализован' }, { status: 501 })
})
