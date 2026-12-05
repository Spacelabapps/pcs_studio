-- 0011: автор проекта по умолчанию — текущий пользователь.
-- Клиент может вставлять проект без created_by/updated_by.

alter table core.projects alter column created_by set default auth.uid();
alter table core.projects alter column updated_by set default auth.uid();

comment on column core.projects.created_by is 'Автор проекта (по умолчанию auth.uid())';
comment on column core.projects.updated_by is 'Кто последним сохранял снапшот проекта';
