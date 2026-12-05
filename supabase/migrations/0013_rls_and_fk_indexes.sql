-- 0013: производительность RLS и покрытие внешних ключей индексами.
-- 1) auth.uid() в политиках оборачиваем в (select ...) — advisor 0003.
-- 2) Разделяем FOR ALL политики по командам — advisor 0006.
-- 3) Индексы под FK — advisor 0001.

-- Политики организаций и участников
drop policy if exists organizations_select on core.organizations;
create policy organizations_select on core.organizations
  for select to authenticated
  using (core.is_member(id) or created_by = (select auth.uid()));

drop policy if exists memberships_select on core.memberships;
create policy memberships_select on core.memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or core.is_member(org_id));

drop policy if exists memberships_write on core.memberships;
create policy memberships_insert on core.memberships
  for insert to authenticated
  with check (core.has_role(org_id, array['owner', 'admin']::core.org_role[]));
create policy memberships_update on core.memberships
  for update to authenticated
  using (core.has_role(org_id, array['owner', 'admin']::core.org_role[]))
  with check (core.has_role(org_id, array['owner', 'admin']::core.org_role[]));
create policy memberships_delete on core.memberships
  for delete to authenticated
  using (core.has_role(org_id, array['owner', 'admin']::core.org_role[]));

-- Политики каталога
drop policy if exists skus_write on catalog.skus;
create policy skus_insert on catalog.skus
  for insert to authenticated
  with check (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));
create policy skus_update on catalog.skus
  for update to authenticated
  using (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]))
  with check (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));
create policy skus_delete on catalog.skus
  for delete to authenticated
  using (org_id is not null and core.has_role(org_id, array['owner', 'admin', 'engineer']::core.org_role[]));

-- Покрытие внешних ключей
create index if not exists organizations_created_by_idx on core.organizations (created_by);
create index if not exists memberships_invited_by_idx on core.memberships (invited_by);
create index if not exists projects_created_by_idx on core.projects (created_by);
create index if not exists projects_updated_by_idx on core.projects (updated_by);

create index if not exists floors_org_idx on core.floors (org_id);
create index if not exists floors_project_org_idx on core.floors (project_id, org_id);

create index if not exists rooms_org_idx on core.rooms (org_id);
create index if not exists rooms_floor_project_idx on core.rooms (floor_id, project_id);

create index if not exists consumers_org_idx on core.consumers (org_id);
create index if not exists consumers_project_org_idx on core.consumers (project_id, org_id);
create index if not exists consumers_room_project_idx on core.consumers (room_id, project_id);

create index if not exists circuits_org_idx on core.circuits (org_id);
create index if not exists circuits_project_org_idx on core.circuits (project_id, org_id);
create index if not exists circuits_room_project_idx on core.circuits (room_id, project_id);

create index if not exists devices_org_idx on core.project_devices (org_id);
create index if not exists devices_project_org_idx on core.project_devices (project_id, org_id);
create index if not exists devices_circuit_project_idx on core.project_devices (circuit_id, project_id);
create index if not exists devices_parent_idx on core.project_devices (parent_id);
create index if not exists devices_sku_idx on core.project_devices (sku_id);

create index if not exists revisions_org_idx on core.project_revisions (org_id);
create index if not exists revisions_author_idx on core.project_revisions (author);

create index if not exists test_protocols_org_idx on core.test_protocols (org_id);
create index if not exists test_protocols_performer_idx on core.test_protocols (performed_by);

create index if not exists exports_org_idx on core.exports (org_id);
create index if not exists exports_requester_idx on core.exports (requested_by);

create index if not exists share_links_org_idx on core.share_links (org_id);
create index if not exists share_links_creator_idx on core.share_links (created_by);

create index if not exists skus_brand_idx on catalog.skus (brand_code);
create index if not exists sku_equivalents_target_idx on catalog.sku_equivalents (equivalent_id);
