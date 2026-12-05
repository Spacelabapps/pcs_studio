-- 0002: мультитенантность. Перечисления вынесены сюда, чтобы таблицы
-- организаций могли ссылаться на billing.plan_tier.

create type core.org_role as enum ('owner', 'admin', 'engineer', 'viewer');
create type billing.plan_tier as enum ('free', 'pro', 'studio', 'enterprise');
create type billing.subscription_status as enum (
  'trialing', 'active', 'past_due', 'canceled', 'incomplete'
);

create table if not exists core.organizations (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(name) between 1 and 120),
  slug          extensions.citext not null unique,
  plan          billing.plan_tier not null default 'free',
  seats         int  not null default 1 check (seats between 1 and 1000),
  brand_default text not null default 'se',
  settings      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

create table if not exists core.memberships (
  org_id     uuid not null references core.organizations (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       core.org_role not null default 'engineer',
  invited_by uuid references auth.users (id),
  joined_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index if not exists memberships_user_idx on core.memberships (user_id);

comment on table core.organizations is
  'Тенант верхнего уровня: организация-проектировщик или монтажная фирма';
comment on column core.organizations.slug is 'ЧПУ-идентификатор организации (case-insensitive)';
comment on column core.organizations.plan is 'Текущий тариф, дублируется в billing.subscriptions';
comment on column core.organizations.brand_default is
  'Код бренда по умолчанию для новых проектов (catalog.brands.code)';
comment on column core.organizations.settings is 'Пользовательские настройки организации';

comment on table core.memberships is
  'Участие пользователей в организации и их роль — основа RLS-политик';
comment on column core.memberships.role is
  'owner — полный доступ, admin — управление, engineer — проектирование, viewer — только чтение';
