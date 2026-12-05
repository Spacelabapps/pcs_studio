import { asUser } from '../_shared/db.ts'

const LIMITS = {
  free: { projects: 3, pdf: 5, seats: 1, devices: 24, customSku: 0 },
  pro: { projects: 50, pdf: 200, seats: 3, devices: 120, customSku: 50 },
  studio: { projects: 500, pdf: 2000, seats: 15, devices: 400, customSku: 500 },
  enterprise: {
    projects: Number.POSITIVE_INFINITY,
    pdf: Number.POSITIVE_INFINITY,
    seats: 100,
    devices: Number.POSITIVE_INFINITY,
    customSku: Number.POSITIVE_INFINITY,
  },
} as const

type Resource = keyof (typeof LIMITS)['free']
type Plan = keyof typeof LIMITS

Deno.serve(async (req) => {
  const sb = asUser(req)
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return new Response('unauthorized', { status: 401 })

  const { orgId, resource } = (await req.json()) as { orgId: string; resource: Resource }
  const { data: org } = await sb.from('organizations').select('plan').eq('id', orgId).single()
  const plan = ((org?.plan as Plan | undefined) ?? 'free') satisfies Plan
  const limit = LIMITS[plan][resource]

  // Использование читается из usage_counters после применения миграций.
  return Response.json(
    { allowed: limit > 0, used: 0, limit, plan },
    { headers: { 'Cache-Control': 'private, max-age=30' } },
  )
})
