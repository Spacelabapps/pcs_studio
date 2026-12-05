-- 0001: схемы и расширения.
-- Домен живёт в core, номенклатура — в catalog, подписки — в billing.
-- public оставляем только под API-слой PostgREST (представления и RPC).

create schema if not exists core;
create schema if not exists catalog;
create schema if not exists billing;

create extension if not exists citext with schema extensions;
create extension if not exists pg_trgm with schema extensions;

comment on schema core is
  'NOCTURNE domain: организации, участники, проекты, электрика, ревизии, испытания';
comment on schema catalog is
  'NOCTURNE catalog: бренды, артикулы, эквиваленты для умной замены';
comment on schema billing is
  'NOCTURNE billing: подписки, тарифные лимиты и счётчики квот';
comment on schema public is
  'NOCTURNE API: updatable views и RPC поверх core/catalog/billing для PostgREST';

grant usage on schema core to authenticated, service_role;
grant usage on schema catalog to authenticated, service_role;
grant usage on schema billing to authenticated, service_role;
