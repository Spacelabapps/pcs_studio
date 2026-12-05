-- 0012: фиксируем search_path у служебного триггера (advisor 0011).

create or replace function core.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
