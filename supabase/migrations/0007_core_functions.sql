-- 0007: функции домена, триггеры и RPC сохранения снапшота.

-- 1. Служебные триггеры
create or replace function core.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger organizations_touch_updated_at
before update on core.organizations
for each row execute function core.touch_updated_at();

create trigger projects_touch_updated_at
before update on core.projects
for each row execute function core.touch_updated_at();

create trigger subscriptions_touch_updated_at
before update on billing.subscriptions
for each row execute function core.touch_updated_at();

-- 2. Проверки доступа (SECURITY DEFINER, чтобы не рекурсировать политики memberships)
create or replace function core.is_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = core, public
as $$
  select exists (
    select 1
    from core.memberships m
    where m.org_id = p_org
      and m.user_id = auth.uid()
  );
$$;

create or replace function core.has_role(p_org uuid, p_roles core.org_role[])
returns boolean
language sql
stable
security definer
set search_path = core, public
as $$
  select exists (
    select 1
    from core.memberships m
    where m.org_id = p_org
      and m.user_id = auth.uid()
      and m.role = any (p_roles)
  );
$$;

-- 3. Онбординг организации: владелец, триал и счётчик периода
create or replace function core.bootstrap_organization()
returns trigger
language plpgsql
security definer
set search_path = core, billing, public
as $$
begin
  if auth.uid() is not null then
    insert into core.memberships (org_id, user_id, role)
    values (new.id, auth.uid(), 'owner')
    on conflict do nothing;
  end if;

  insert into billing.subscriptions (org_id, status, tier)
  values (new.id, 'trialing', new.plan)
  on conflict (org_id) do nothing;

  insert into billing.usage_counters (org_id)
  values (new.id)
  on conflict do nothing;

  return new;
end;
$$;

create trigger organizations_bootstrap
after insert on core.organizations
for each row execute function core.bootstrap_organization();

-- 4. Аудит изменений проекта
create or replace function core.audit_project_change()
returns trigger
language plpgsql
security definer
set search_path = core, public
as $$
begin
  insert into core.audit_log (org_id, actor, action, entity, entity_id, diff)
  values (
    coalesce(new.org_id, old.org_id),
    auth.uid(),
    'project.' || lower(tg_op),
    'project',
    coalesce(new.id, old.id),
    case
      when tg_op = 'DELETE' then jsonb_build_object('name', old.name)
      else jsonb_build_object(
        'revision', new.revision,
        'status', new.status,
        'name', new.name
      )
    end
  );
  return coalesce(new, old);
end;
$$;

create trigger projects_audit
after insert or update or delete on core.projects
for each row execute function core.audit_project_change();

-- 5. Сохранение снапшота с оптимистичной проверкой ревизии
create or replace function core.save_project_snapshot(
  p_project       uuid,
  p_base_revision int,
  p_params        jsonb default null,
  p_layout        jsonb default null
)
returns int
language plpgsql
security invoker
set search_path = core, public
as $$
declare
  current_project  core.projects;
  next_revision    int;
  snapshot_payload jsonb;
begin
  select * into current_project
  from core.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project % not found', p_project using errcode = 'P0002';
  end if;

  if current_project.revision <> p_base_revision then
    raise exception 'revision conflict: current %, base %',
      current_project.revision, p_base_revision
      using errcode = '40001';
  end if;

  next_revision := current_project.revision + 1;
  snapshot_payload := jsonb_build_object(
    'params', coalesce(p_params, current_project.params),
    'layout', coalesce(p_layout, current_project.layout)
  );

  update core.projects
  set params     = coalesce(p_params, params),
      layout     = coalesce(p_layout, layout),
      revision   = next_revision,
      updated_by = auth.uid()
  where id = p_project;

  insert into core.project_revisions (project_id, org_id, revision, snapshot, author)
  values (p_project, current_project.org_id, next_revision, snapshot_payload, auth.uid());

  return next_revision;
end;
$$;

grant execute on function core.is_member(uuid) to authenticated, service_role;
grant execute on function core.has_role(uuid, core.org_role[]) to authenticated, service_role;
grant execute on function core.save_project_snapshot(uuid, int, jsonb, jsonb)
  to authenticated, service_role;

comment on function core.is_member(uuid) is 'Состоит ли текущий пользователь в организации';
comment on function core.has_role(uuid, core.org_role[]) is
  'Проверка роли текущего пользователя в организации — используется в RLS';
comment on function core.save_project_snapshot(uuid, int, jsonb, jsonb) is
  'Атомарно сохраняет params/layout, поднимает ревизию и пишет снапшот в историю';
