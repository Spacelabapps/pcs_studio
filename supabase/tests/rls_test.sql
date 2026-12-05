-- pgTAP: изоляция тенантов и права записи для схемы core.
-- Запуск: supabase test db (локальный стек) или pg_prove supabase/tests.
-- Тест самодостаточен: создаёт пользователей/организации и откатывает всё в rollback.

begin;
create extension if not exists pgtap with schema extensions;

set search_path = extensions, public, core;

select plan(8);

-- Фикстуры
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rls-a@nocturne.test'),
  ('22222222-2222-2222-2222-222222222222', 'rls-b@nocturne.test');

insert into core.organizations (id, name, slug) values
  ('aaaa0000-0000-0000-0000-000000000001', 'RLS Org A', 'rls-org-a'),
  ('aaaa0000-0000-0000-0000-000000000002', 'RLS Org B', 'rls-org-b');

insert into core.memberships (org_id, user_id, role) values
  ('aaaa0000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'engineer');

insert into core.projects (id, org_id, name) values
  ('bbbb0000-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', 'Проект A');

-- Пользователь A
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.projects),
  1::bigint,
  'A видит проект своей организации через public.projects'
);

select is(
  (select count(*) from public.organizations),
  1::bigint,
  'A видит только свою организацию'
);

select lives_ok(
  $$ insert into core.projects (org_id, name) values ('aaaa0000-0000-0000-0000-000000000001', 'Новый проект A') $$,
  'A может создавать проект в своей организации'
);

select throws_ok(
  $$ insert into core.projects (org_id, name) values ('aaaa0000-0000-0000-0000-000000000002', 'Чужой проект') $$,
  '42501',
  null,
  'A не может писать в чужую организацию'
);

select is(
  public.save_project_snapshot(
    'bbbb0000-0000-0000-0000-000000000001',
    1,
    '{"phases": 3}'::jsonb,
    '{"rails": []}'::jsonb
  ),
  2,
  'RPC save_project_snapshot поднимает ревизию до 2'
);

-- Пользователь B
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.projects),
  0::bigint,
  'B не видит проекты организации A'
);

select is(
  (select count(*) from public.audit_log),
  0::bigint,
  'B не читает журнал аудита чужой организации'
);

select cmp_ok(
  (select count(*) from public.catalog_skus),
  '>',
  0::bigint,
  'Глобальный каталог доступен любому аутентифицированному'
);

select * from finish();
rollback;
