-- 0005: номенклатура. Глобальные артикулы (org_id is null) доступны всем,
-- тенантные — только своей организации. Эквиваленты питают «умную замену».

create table catalog.brands (
  code         text primary key,
  name         text not null,
  price_mult   numeric(4,2) not null default 1.00 check (price_mult > 0),
  breaking_ka  numeric(4,1) not null default 6 check (breaking_ka > 0),
  quality_index smallint not null default 80 check (quality_index between 0 and 100),
  lead_days    smallint not null default 5 check (lead_days >= 0),
  country      text
);

create table catalog.skus (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid references core.organizations (id) on delete cascade,
  brand_code  text references catalog.brands (code) on update cascade on delete set null,
  article     text not null,
  kind        text not null,
  name        text not null,
  rating      text,
  modules     int  not null default 1 check (modules between 1 and 12),
  amps        numeric(7,2) check (amps >= 0),
  poles       text,
  breaking_ka numeric(6,2) check (breaking_ka >= 0),
  diff_ma     numeric(7,2) not null default 0 check (diff_ma >= 0),
  price       numeric(12,2) not null default 0 check (price >= 0),
  currency    char(3) not null default 'RUB',
  color       text not null default '#6FA8FF',
  attrs       jsonb not null default '{}'::jsonb,
  is_active   boolean not null default true,
  updated_at  timestamptz not null default now(),
  unique (org_id, article)
);

create unique index skus_global_article_idx
  on catalog.skus (article) where org_id is null;

create index skus_kind_amps_idx on catalog.skus (kind, amps) where is_active;

create index skus_search_idx
  on catalog.skus using gin (to_tsvector('russian', name || ' ' || article));

create table catalog.sku_equivalents (
  sku_id        uuid not null references catalog.skus (id) on delete cascade,
  equivalent_id uuid not null references catalog.skus (id) on delete cascade,
  score         smallint not null default 100 check (score between 0 and 100),
  note          text,
  primary key (sku_id, equivalent_id),
  check (sku_id <> equivalent_id)
);

alter table core.project_devices
  add constraint project_devices_sku_fk
  foreign key (sku_id) references catalog.skus (id) on delete set null;

comment on table catalog.brands is 'Профили производителей: множитель цены, кА, срок поставки';
comment on table catalog.skus is 'Артикулы: глобальный каталог + собственные позиции организации';
comment on column catalog.skus.org_id is 'NULL — глобальный артикул, иначе собственный артикул тенанта';
comment on table catalog.sku_equivalents is 'Оценённые эквиваленты для замены производителя';

insert into catalog.brands (code, name, price_mult, breaking_ka, quality_index, lead_days, country)
values
  ('se',      'Systeme Electric', 1.00, 6.0, 92, 4,  'RU'),
  ('abb',     'ABB',              1.35, 6.0, 98, 7,  'DE'),
  ('hager',   'Hager',            1.28, 6.0, 96, 8,  'DE'),
  ('legrand', 'Legrand',          1.22, 6.0, 95, 6,  'FR'),
  ('iek',     'IEK',              0.72, 4.5, 78, 3,  'RU'),
  ('dekraft', 'DEKraft',          0.68, 4.5, 75, 3,  'RU')
on conflict (code) do nothing;

insert into catalog.skus
  (org_id, brand_code, article, kind, name, rating, modules, amps, poles, breaking_ka, diff_ma, price, color)
values
  (null, 'se',  'SE-SH201-C16-1P', 'mcb',   'Автомат C16 1P',      'C16',         1, 16, '1P', 6.0,  0, 890,  '#6FA8FF'),
  (null, 'se',  'SE-SH201-C10-1P', 'mcb',   'Автомат C10 1P',      'C10',         1, 10, '1P', 6.0,  0, 890,  '#6FA8FF'),
  (null, 'se',  'SE-SH204-C40-4P', 'mcb',   'Автомат C40 4P',      'C40',         4, 40, '4P', 6.0,  0, 3900, '#6FA8FF'),
  (null, 'se',  'SE-RCBO-C16-30',  'rcbo',  'АВДТ C16 / 30мА',     'C16 / 30мА',  2, 16, '2P', 6.0, 30, 5200, '#B98CFF'),
  (null, 'se',  'SE-RCD-40-30',    'rcd',   'УЗО 40А / 30мА',      '40 А / 30мА', 2, 40, '2P', null,30, 4300, '#4FBF8B'),
  (null, 'se',  'SE-RN-63',        'relay', 'Реле напряжения 63А', '63 А',        2, 63, '2P', null, 0, 5400, '#48D1CC'),
  (null, 'se',  'SE-SPD2-40',      'spd',   'УЗИП класс II 40 кА', '40 кА',       4, 40, '4P', null, 0, 9800, '#FFB020'),
  (null, 'se',  'SE-METER-3F',     'meter', 'Счётчик 3ф DIN',      '5(80) А',     4, 80, '4P', null, 0, 6900, '#C9CDD3'),
  (null, 'abb', 'ABB-S201-C16-1P', 'mcb',   'Автомат C16 1P ABB',  'C16',         1, 16, '1P', 6.0,  0, 1320, '#EF4444'),
  (null, 'iek', 'IEK-C16-1P',      'mcb',   'Автомат C16 1P IEK',  'C16',         1, 16, '1P', 4.5,  0, 420,  '#FACC15')
on conflict do nothing;
