/**
 * Вебхук Stripe. Деплой: supabase functions deploy stripe-webhook --no-verify-jwt
 * Подпись события — единственная аутентификация; секреты в Edge secrets.
 */
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 })

  // TODO после миграций: constructEventAsync + upsert subscriptions/organizations
  return new Response('ok')
})
