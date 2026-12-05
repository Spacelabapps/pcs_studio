import { asUser } from '../_shared/db.ts'

/**
 * Генерация PDF комплекта.
 * Станет рабочим после миграций и появления пакета @nocturne/core в npm
 * (buildModel + renderPrintSheet + Browserless).
 */
Deno.serve(async (req) => {
  const sb = asUser(req)
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return new Response('unauthorized', { status: 401 })

  return Response.json(
    { error: 'render-pdf ещё не подключён: требуются миграции, @nocturne/core и Browserless' },
    { status: 501 },
  )
})
