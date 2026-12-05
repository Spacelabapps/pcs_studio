-- 0010: владелец видит только что созданную организацию в RETURNING.
-- Членство создаётся AFTER-триггером, поэтому в снапшоте команды INSERT
-- функция is_member() ещё не видит новую строку memberships.

alter table core.organizations
  add column if not exists created_by uuid default auth.uid() references auth.users (id);

drop policy if exists organizations_select on core.organizations;

create policy organizations_select on core.organizations
  for select to authenticated
  using (core.is_member(id) or created_by = auth.uid());

-- представление должно подхватить новую колонку
create or replace view public.organizations
  with (security_invoker = true) as select * from core.organizations;

grant select on public.organizations to authenticated;

comment on column core.organizations.created_by is
  'Кто создал организацию; используется для видимости сразу после INSERT';
