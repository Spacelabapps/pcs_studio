-- 0004: рабочий процесс — ревизии, протоколы испытаний, экспорт PDF,
-- публичные ссылки и журнал аудита.

create table core.project_revisions (
  id         bigserial primary key,
  project_id uuid not null references core.projects (id) on delete cascade,
  org_id     uuid not null references core.organizations (id) on delete cascade,
  revision   int  not null check (revision > 0),
  snapshot   jsonb not null,
  patch      jsonb,
  author     uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (project_id, revision)
);

create index project_revisions_project_idx
  on core.project_revisions (project_id, revision desc);

create table core.test_protocols (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references core.projects (id) on delete cascade,
  org_id       uuid not null references core.organizations (id) on delete cascade,
  device_tag   text not null,
  test_kind    text not null
               check (test_kind in ('rcd_test', 'short_circuit', 'leakage', 'overload', 'surge', 'arc')),
  trip_ms      int check (trip_ms >= 0),
  threshold    numeric(10,2),
  passed       boolean,
  log          jsonb not null default '[]'::jsonb,
  performed_by uuid references auth.users (id),
  performed_at timestamptz not null default now()
);

create index test_protocols_project_idx on core.test_protocols (project_id, performed_at desc);

create table core.exports (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references core.projects (id) on delete cascade,
  org_id       uuid not null references core.organizations (id) on delete cascade,
  kind         text not null default 'pdf' check (kind in ('pdf', 'svg', 'csv', 'xlsx')),
  storage_path text,
  pages        int check (pages >= 0),
  bytes        bigint check (bytes >= 0),
  status       text not null default 'queued'
               check (status in ('queued', 'running', 'ready', 'failed')),
  error        text,
  requested_by uuid references auth.users (id),
  created_at   timestamptz not null default now()
);

create index exports_project_idx on core.exports (project_id, created_at desc);

create table core.share_links (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references core.projects (id) on delete cascade,
  org_id        uuid not null references core.organizations (id) on delete cascade,
  token         text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  scope         text not null default 'view' check (scope in ('view', 'comment')),
  expires_at    timestamptz default now() + interval '30 days',
  password_hash text,
  created_by    uuid references auth.users (id),
  created_at    timestamptz not null default now()
);

create index share_links_project_idx on core.share_links (project_id);

create table core.audit_log (
  id         bigserial primary key,
  org_id     uuid,
  actor      uuid,
  action     text not null,
  entity     text,
  entity_id  uuid,
  diff       jsonb,
  ip         inet,
  created_at timestamptz not null default now()
);

create index audit_log_org_idx on core.audit_log (org_id, created_at desc);

comment on table core.project_revisions is
  'История ревизий: полный снапшот + компактный immer-patch для отката';
comment on table core.test_protocols is
  'Протоколы испытаний защит (УЗО, КЗ, утечка, перегруз) — вход в отчёт PDF';
comment on table core.exports is 'Очередь серверного рендера PDF/SVG через Edge Function';
comment on table core.share_links is 'Публичные ссылки на проект (view/comment) с TTL';
comment on table core.audit_log is 'Неизменяемый журнал действий для разбора инцидентов';
