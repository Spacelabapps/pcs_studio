-- 0009: API-слой PostgREST. Клиент обращается только к public, где лежат
-- updatable views поверх core/catalog/billing. RLS базовых таблиц сохраняется,
-- потому что представления объявлены как security_invoker.

-- Права на базовые схемы (RLS продолжает ограничивать строки)
grant select, insert, update, delete on all tables in schema core to authenticated;
grant select, insert, update, delete on all tables in schema catalog to authenticated;
grant select on all tables in schema billing to authenticated;

grant usage, select on all sequences in schema core to authenticated;

grant all on all tables in schema core, catalog, billing to service_role;
grant usage, select on all sequences in schema core, billing to service_role;

-- Представления публичной схемы
create or replace view public.organizations
  with (security_invoker = true) as select * from core.organizations;

create or replace view public.memberships
  with (security_invoker = true) as select * from core.memberships;

create or replace view public.projects
  with (security_invoker = true) as select * from core.projects;

create or replace view public.floors
  with (security_invoker = true) as select * from core.floors;

create or replace view public.rooms
  with (security_invoker = true) as select * from core.rooms;

create or replace view public.consumers
  with (security_invoker = true) as select * from core.consumers;

create or replace view public.circuits
  with (security_invoker = true) as select * from core.circuits;

create or replace view public.project_devices
  with (security_invoker = true) as select * from core.project_devices;

create or replace view public.project_revisions
  with (security_invoker = true) as select * from core.project_revisions;

create or replace view public.test_protocols
  with (security_invoker = true) as select * from core.test_protocols;

create or replace view public.exports
  with (security_invoker = true) as select * from core.exports;

create or replace view public.share_links
  with (security_invoker = true) as select * from core.share_links;

create or replace view public.audit_log
  with (security_invoker = true) as select * from core.audit_log;

create or replace view public.brands
  with (security_invoker = true) as select * from catalog.brands;

create or replace view public.catalog_skus
  with (security_invoker = true) as select * from catalog.skus;

create or replace view public.sku_equivalents
  with (security_invoker = true) as select * from catalog.sku_equivalents;

create or replace view public.subscriptions
  with (security_invoker = true) as select * from billing.subscriptions;

create or replace view public.usage_counters
  with (security_invoker = true) as select * from billing.usage_counters;

create or replace view public.plan_limits
  with (security_invoker = true) as select * from billing.plan_limits;

-- Гранты на представления: чтение — всё, запись — только изменяемые сущности
grant select on all tables in schema public to authenticated;

grant insert, update, delete on
  public.organizations,
  public.memberships,
  public.projects,
  public.floors,
  public.rooms,
  public.consumers,
  public.circuits,
  public.project_devices,
  public.test_protocols,
  public.exports,
  public.share_links,
  public.catalog_skus
to authenticated;

-- RPC-обёртки: клиент вызывает rpc() и не знает про core
create or replace function public.create_project(
  p_org    uuid,
  p_name   text,
  p_params jsonb default '{}'::jsonb,
  p_layout jsonb default '{"rails": []}'::jsonb
)
returns uuid
language sql
security invoker
set search_path = public, core
as $$
  insert into core.projects (org_id, name, params, layout, created_by)
  values (p_org, p_name, coalesce(p_params, '{}'::jsonb), coalesce(p_layout, '{"rails": []}'::jsonb), auth.uid())
  returning id;
$$;

create or replace function public.save_project_snapshot(
  p_project       uuid,
  p_base_revision int,
  p_params        jsonb default null,
  p_layout        jsonb default null
)
returns int
language sql
security invoker
set search_path = public, core
as $$
  select core.save_project_snapshot(p_project, p_base_revision, p_params, p_layout);
$$;

create or replace function public.save_project_patch(
  p_project       uuid,
  p_base_revision int,
  p_patches       jsonb
)
returns int
language sql
security invoker
set search_path = public, core
as $$
  select core.save_project_snapshot(p_project, p_base_revision, null, null);
$$;

grant execute on function public.create_project(uuid, text, jsonb, jsonb) to authenticated;
grant execute on function public.save_project_snapshot(uuid, int, jsonb, jsonb) to authenticated;
grant execute on function public.save_project_patch(uuid, int, jsonb) to authenticated;

comment on view public.projects is
  'API-представление core.projects: params + layout jsonb и оптимистичная ревизия';
comment on function public.save_project_snapshot(uuid, int, jsonb, jsonb) is
  'Сохраняет снапшот проекта с проверкой ревизии; конфликт — SQLSTATE 40001';

notify pgrst, 'reload schema';

