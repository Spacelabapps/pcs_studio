-- 0008: RLS — единственная граница безопасности, клиент ходит в PostgREST напрямую.
-- Чтение — любой участник организации, запись — owner/admin/engineer.

alter table core.organizations     enable row level security;
alter table core.memberships       enable row level security;
alter table core.projects          enable row level security;
alter table core.floors            enable row level security;
alter table core.rooms             enable row level security;
alter table core.consumers         enable row level security;
alter table core.circuits          enable row level security;
alter table core.project_devices   enable row level security;
alter table core.project_revisions enable row level security;
alter table core.test_protocols    enable row level security;
alter table core.exports           enable row level security;
alter table core.share_links       enable row level security;
alter table core.audit_log         enable row level security;

alter table catalog.brands          enable row level security;
alter table catalog.skus            enable row level security;
alter table catalog.sku_equivalents enable row level security;

alter table billing.subscriptions  enable row level security;
alter table billing.usage_counters enable row level security;
alter table billing.plan_limits    enable row level security;

-- Организации
create policy organizations_select on core.organizations
  for select to authenticated
  using (core.is_member(id));

create policy organizations_insert on core.organizations
  for insert to authenticated
  with check (true);

create policy organizations_update on core.organizations
  for update to authenticated
  using (core.has_role(id, array['owner', 'admin']::core.org_role[]))
  with check (core.has_role(id, array['owner', 'admin']::core.org_role[]));

-- Участники
create policy memberships_select on core.memberships
  for select to authenticated
  using (user_id = auth.uid() or core.is_member(org_id));

create policy memberships_write on core.memberships
  for all to authenticated
  using (core.has_role(org_id, array['owner', 'admin']::core.org_role[]))
  with check (core.has_role(org_id, array['owner', 'admin']::core.org_role[]));

-- Проекты
create policy projects_select on core.projects
  for select to authenticated
  using (core.is_member(org_id) and deleted_at is null);

create policy projects_insert on core.projects
  for insert to authenticated
  with check (core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));

create policy projects_update on core.projects
  for update to authenticated
  using (core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]))
  with check (core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));

create policy projects_delete on core.projects
  for delete to authenticated
  using (core.has_role(org_id, array['owner', 'admin']::core.org_role[]));

-- Дочерние сущности проекта: единый шаблон
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'floors', 'rooms', 'consumers', 'circuits', 'project_devices',
    'test_protocols', 'exports', 'share_links'
  ]
  loop
    execute format(
      'create policy %I on core.%I for select to authenticated using (core.is_member(org_id))',
      table_name || '_select', table_name
    );
    execute format(
      'create policy %I on core.%I for insert to authenticated
         with check (core.has_role(org_id, array[''owner'', ''admin'', ''engineer'']::core.org_role[]))',
      table_name || '_insert', table_name
    );
    execute format(
      'create policy %I on core.%I for update to authenticated
         using (core.has_role(org_id, array[''owner'', ''admin'', ''engineer'']::core.org_role[]))
         with check (core.has_role(org_id, array[''owner'', ''admin'', ''engineer'']::core.org_role[]))',
      table_name || '_update', table_name
    );
    execute format(
      'create policy %I on core.%I for delete to authenticated
         using (core.has_role(org_id, array[''owner'', ''admin'', ''engineer'']::core.org_role[]))',
      table_name || '_delete', table_name
    );
  end loop;
end;
$$;

-- Ревизии: историю можно только читать и добавлять, но не переписывать
create policy project_revisions_select on core.project_revisions
  for select to authenticated
  using (core.is_member(org_id));

create policy project_revisions_insert on core.project_revisions
  for insert to authenticated
  with check (core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));

-- Аудит: читают только owner/admin, записывает SECURITY DEFINER триггер
create policy audit_log_select on core.audit_log
  for select to authenticated
  using (org_id is not null and core.has_role(org_id, array['owner', 'admin']::core.org_role[]));

-- Каталог
create policy brands_select on catalog.brands
  for select to authenticated
  using (true);

create policy skus_select on catalog.skus
  for select to authenticated
  using (org_id is null or core.is_member(org_id));

create policy skus_write on catalog.skus
  for all to authenticated
  using (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]))
  with check (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));

create policy sku_equivalents_select on catalog.sku_equivalents
  for select to authenticated
  using (true);

-- Биллинг: чтение своей организации, запись — только service_role (webhook)
create policy subscriptions_select on billing.subscriptions
  for select to authenticated
  using (core.is_member(org_id));

create policy usage_counters_select on billing.usage_counters
  for select to authenticated
  using (core.is_member(org_id));

create policy plan_limits_select on billing.plan_limits
  for select to authenticated
  using (true);
