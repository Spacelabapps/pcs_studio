-- 0006: биллинг и квоты. Лимиты тарифов лежат в таблице, чтобы Edge Function
-- entitlement-check читала их из БД, а не из захардкоженных значений.

create table billing.subscriptions (
  org_id             uuid primary key references core.organizations (id) on delete cascade,
  provider           text not null default 'stripe',
  customer_id        text,
  subscription_id    text unique,
  status             billing.subscription_status not null default 'trialing',
  tier               billing.plan_tier not null default 'free',
  current_period_end timestamptz,
  trial_ends_at      timestamptz default now() + interval '14 days',
  raw                jsonb,
  updated_at         timestamptz not null default now()
);

create table billing.usage_counters (
  org_id           uuid not null references core.organizations (id) on delete cascade,
  period           date not null default date_trunc('month', now())::date,
  projects_created int    not null default 0 check (projects_created >= 0),
  pdf_rendered     int    not null default 0 check (pdf_rendered >= 0),
  ai_requests      int    not null default 0 check (ai_requests >= 0),
  storage_bytes    bigint not null default 0 check (storage_bytes >= 0),
  primary key (org_id, period)
);

create table billing.plan_limits (
  tier       billing.plan_tier primary key,
  projects   int,          -- NULL = без ограничений
  pdf        int,
  seats      int,
  devices    int,
  custom_sku int
);

insert into billing.plan_limits (tier, projects, pdf, seats, devices, custom_sku)
values
  ('free',       3,    5,    1,   24,   0),
  ('pro',        50,   200,  3,   120,  50),
  ('studio',     500,  2000, 15,  400,  500),
  ('enterprise', null, null, 100, null, null)
on conflict (tier) do nothing;

comment on table billing.subscriptions is 'Зеркало подписки Stripe для быстрых проверок квот';
comment on table billing.usage_counters is 'Счётчики потребления по месяцам: проекты, PDF, AI, storage';
comment on table billing.plan_limits is 'Лимиты тарифов; NULL означает отсутствие ограничения';
