-- 0014: последний непокрытый внешний ключ — rooms (project_id, org_id).

create index if not exists rooms_project_org_idx on core.rooms (project_id, org_id);
