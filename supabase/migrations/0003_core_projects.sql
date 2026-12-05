-- 0003: проектная модель. У каждой дочерней сущности есть org_id и project_id,
-- а составные внешние ключи (id, project_id) гарантируют, что помещение, группа
-- и аппарат не «утекут» в чужой проект.

create type core.project_status as enum ('draft', 'review', 'approved', 'archived');

create table core.projects (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references core.organizations (id) on delete cascade,
  name         text not null check (length(name) between 1 and 160),
  object_type  text not null default 'house',
  params       jsonb not null default '{}'::jsonb,
  layout       jsonb not null default '{"rails": []}'::jsonb,
  core_version text not null default '3.0.0',
  revision     int  not null default 1 check (revision > 0),
  status       core.project_status not null default 'draft',
  created_by   uuid references auth.users (id),
  updated_by   uuid references auth.users (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  unique (id, org_id)
);

create index projects_org_updated_idx
  on core.projects (org_id, updated_at desc)
  where deleted_at is null;

create table core.floors (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  org_id     uuid not null references core.organizations (id) on delete cascade,
  name       text not null check (length(name) between 1 and 80),
  level      int  not null default 0,
  unique (id, project_id),
  foreign key (project_id, org_id) references core.projects (id, org_id) on delete cascade
);

create index floors_project_idx on core.floors (project_id);

create table core.rooms (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null,
  org_id        uuid not null references core.organizations (id) on delete cascade,
  floor_id      uuid,
  name          text not null check (length(name) between 1 and 80),
  room_type     text not null default 'living',
  area          numeric(8,2) not null default 18 check (area > 0),
  perimeter     numeric(8,2) not null default 17 check (perimeter > 0),
  height        numeric(5,2) not null default 3 check (height > 0),
  distance      numeric(7,2) not null default 12 check (distance >= 0),
  wiring_method text not null default 'hidden'
                check (wiring_method in ('hidden', 'conduit', 'tray')),
  wetness       smallint not null default 0 check (wetness between 0 and 2),
  demand_factor numeric(3,2) not null default 0.70
                check (demand_factor between 0.10 and 1.00),
  geom          jsonb,
  unique (id, project_id),
  foreign key (project_id, org_id) references core.projects (id, org_id) on delete cascade,
  foreign key (floor_id, project_id) references core.floors (id, project_id) on delete set null
);

create index rooms_project_idx on core.rooms (project_id);

create table core.consumers (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  room_id    uuid not null,
  org_id     uuid not null references core.organizations (id) on delete cascade,
  name       text not null check (length(name) between 1 and 80),
  power_kw   numeric(8,3) not null check (power_kw > 0),
  qty        int  not null default 1 check (qty between 1 and 200),
  phases     smallint not null default 1 check (phases in (1, 3)),
  category   text not null default 'socket',
  inrush     boolean not null default false,
  foreign key (project_id, org_id) references core.projects (id, org_id) on delete cascade,
  foreign key (room_id, project_id) references core.rooms (id, project_id) on delete cascade
);

create index consumers_room_idx on core.consumers (room_id);
create index consumers_project_idx on core.consumers (project_id);

create table core.circuits (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null,
  org_id       uuid not null references core.organizations (id) on delete cascade,
  room_id      uuid,
  tag          text,
  name         text not null check (length(name) between 1 and 120),
  power_kw     numeric(8,3) not null default 0 check (power_kw >= 0),
  phases       smallint not null default 1 check (phases in (1, 3)),
  phase_assign text not null default 'L1' check (phase_assign in ('L1', 'L2', 'L3')),
  category     text not null default 'socket',
  is_wet       boolean not null default false,
  is_outdoor   boolean not null default false,
  has_motor    boolean not null default false,
  length_m     numeric(7,2) not null default 20 check (length_m >= 0),
  breaker_a    int check (breaker_a > 0),
  cable_mm2    numeric(5,2) check (cable_mm2 > 0),
  curve        char(1) default 'C' check (curve in ('B', 'C', 'D')),
  computed     jsonb not null default '{}'::jsonb,
  unique (id, project_id),
  foreign key (project_id, org_id) references core.projects (id, org_id) on delete cascade,
  foreign key (room_id, project_id) references core.rooms (id, project_id) on delete set null
);

create index circuits_project_idx on core.circuits (project_id);

create table core.project_devices (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  org_id     uuid not null references core.organizations (id) on delete cascade,
  circuit_id uuid,
  sku_id     uuid,
  kind       text not null,
  tag        text not null check (length(tag) between 1 and 24),
  name       text,
  rating     text,
  amps       numeric(7,2) check (amps >= 0),
  poles      text,
  ka         numeric(6,2) check (ka >= 0),
  ma         numeric(7,2) check (ma >= 0),
  modules    int not null default 1 check (modules between 1 and 12),
  price      numeric(12,2) not null default 0 check (price >= 0),
  parent_id  uuid references core.project_devices (id) on delete set null,
  rail_index int not null default 0 check (rail_index >= 0),
  slot_index int not null default 0 check (slot_index >= 0),
  state      text not null default 'on' check (state in ('on', 'off', 'tripped')),
  meta       jsonb not null default '{}'::jsonb,
  foreign key (project_id, org_id) references core.projects (id, org_id) on delete cascade,
  foreign key (circuit_id, project_id) references core.circuits (id, project_id) on delete set null
);

create index devices_project_slot_idx
  on core.project_devices (project_id, rail_index, slot_index);

comment on table core.projects is 'Проект щита: паспорт объекта в params, компоновка в layout';
comment on column core.projects.layout is
  'jsonb-снапшот компоновки: аппараты, рейки, провода, стикеры (единый источник для рендера)';
comment on column core.projects.revision is 'Оптимистическая блокировка для совместного редактирования';
comment on column core.projects.core_version is 'Версия расчётного ядра, зафиксированная в проекте';
comment on table core.circuits is 'Групповые линии с результатами расчёта защит в computed';
comment on table core.project_devices is
  'Аппараты DIN: положение на рейке, связь с группой, родительским УЗО и каталогом';
comment on column core.project_devices.rail_index is 'Номер DIN-рейки (0-based)';
comment on column core.project_devices.slot_index is 'Позиция в модулях от начала рейки';

