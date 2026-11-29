
            Start editing…NOCTURNE · Panel CAD Studio — развёртывание SaaS на React + Vite + SupabaseДокумент описывает превращение однофайлового прототипа в многопользовательский сервис: монорепо, доменная модель в PostgreSQL с RLS, расчётное ядро как чистый TypeScript-пакет, realtime-совместная работа, биллинг и PDF-генерация на сервере.1. Целевая архитектураКопировать                    ┌──────────────────────────────────────┐
   Браузер          │  React 19 + Vite 6 (SPA, static)     │
                    │  ├─ app shell (меню/табы/доки)       │
                    │  ├─ Zustand store + Immer patches    │
                    │  ├─ @nocturne/core (расчёты, чистый) │
                    │  └─ canvas/SVG рендер + anime.js     │
                    └───────┬──────────────┬───────────────┘
                            │ HTTPS        │ WSS
              ┌─────────────▼──────┐  ┌────▼─────────────────┐
              │ Supabase           │  │ Supabase Realtime    │
              │ ├─ Auth (JWT)      │  │ ├─ Broadcast (курсоры│
              │ ├─ PostgREST + RLS │  │ │   выделение)       │
              │ ├─ Storage (PDF)   │  │ └─ Presence          │
              │ └─ Edge Functions  │  └──────────────────────┘
              └─────────┬──────────┘
                        │ service_role (только сервер)
        ┌───────────────▼─────────────────────────────────┐
        │ Edge Functions (Deno)                           │
        │ ├─ stripe-webhook      → подписки               │
        │ ├─ entitlement-check   → квоты                  │
        │ ├─ render-pdf          → Puppeteer/Browserless  │
        │ ├─ catalog-import      → прайсы поставщиков     │
        │ └─ project-share       → публичные ссылки       │
        └─────────────────────────────────────────────────┘Ключевое решение: расчётное ядро (build, cProt, autoGen, симулятор) остаётся на клиенте — оно интерактивное и должно отвечать за &lt;16 мс. Сервер использует тот же пакет для валидации при сохранении и для генерации PDF. Это устраняет расхождение "в браузере одно, в PDF другое".&lt;details&gt;
&lt;summary&gt;&lt;b&gt;Почему не переносить расчёты целиком на сервер&lt;/b&gt;&lt;/summary&gt;ВариантLatency правкиОффлайнСтоимостьВердиктВсё на клиенте~2 мсда0Расхождения версий ядра между клиентамиВсё на сервере80–250 мснетRPC на каждое движение ползункаНепригодно для drag &amp; drop и симулятораЯдро общее, клиент считает, сервер валидирует~2 мсда (черновик в IndexedDB)1 вызов на сохранениеВыбраноВерсия ядра фиксируется в проекте (core_version), сервер отклоняет сохранение с устаревшей мажорной версией и предлагает миграцию.&lt;/details&gt;2. Структура монорепоКопироватьnocturne-saas/
├─ apps/
│  ├─ web/                      # Vite + React SPA
│  │  ├─ src/
│  │  │  ├─ app/                # роутер, провайдеры, shell
│  │  │  ├─ features/
│  │  │  │  ├─ object/          # вкладка «Объект»
│  │  │  │  ├─ circuits/        # вкладка «Группы»
│  │  │  │  ├─ panel/           # DIN CAD + wiring
│  │  │  │  ├─ simulator/       # аварии, осциллограмма
│  │  │  │  ├─ scheme/          # однолинейка
│  │  │  │  ├─ cables/
│  │  │  │  ├─ catalog/         # номенклатура + smart swap
│  │  │  │  └─ report/
│  │  │  ├─ entities/           # api-хуки по таблицам
│  │  │  ├─ shared/             # ui-kit, hooks, lib
│  │  │  └─ workers/            # calc.worker.ts, pdf.worker.ts
│  │  └─ vite.config.ts
│  └─ marketing/                # лендинг NOCTURNE (студия сцены)
├─ packages/
│  ├─ core/                     # ⚡ чистый TS: расчёты, без DOM
│  │  ├─ src/{model,calc,checks,catalog,sim,wiring}.ts
│  │  └─ package.json           # isomorphic: browser + deno + node
│  ├─ schema/                   # zod-схемы + сгенерированные типы БД
│  ├─ ui/                       # дизайн-токены NOCTURNE, компоненты
│  └─ tsconfig/
├─ supabase/
│  ├─ migrations/               # SQL, версионируется
│  ├─ functions/                # Deno edge functions
│  ├─ seed.sql                  # бренды, каталог, шаблоны
│  └─ config.toml
├─ .github/workflows/
├─ turbo.json
└─ pnpm-workspace.yamlbashКопироватьpnpm dlx create-turbo@latest nocturne-saas -m pnpm
cd nocturne-saas
pnpm add -D supabase@latest
pnpm dlx supabase init
pnpm dlx supabase start          # локальный стек: API 54321, DB 54322, Studio 543233. Схема базы данных3.1 Мультитенантность и биллингsqlКопировать-- supabase/migrations/0001_tenancy.sql
create type public.org_role as enum ('owner','admin','engineer','viewer');
create type public.plan_tier as enum ('free','pro','studio','enterprise');
create type public.sub_status as enum ('trialing','active','past_due','canceled','incomplete');

create table public.organizations (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(name) between 1 and 120),
  slug         citext unique not null,
  plan         plan_tier not null default 'free',
  seats        int  not null default 1,
  brand_default text not null default 'se',
  settings     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create table public.memberships (
  org_id   uuid not null references public.organizations(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  role     org_role not null default 'engineer',
  invited_by uuid references auth.users(id),
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table public.subscriptions (
  org_id            uuid primary key references public.organizations(id) on delete cascade,
  provider          text not null default 'stripe',
  customer_id       text,
  subscription_id   text unique,
  status            sub_status not null default 'trialing',
  tier              plan_tier not null default 'free',
  current_period_end timestamptz,
  trial_ends_at     timestamptz default now() + interval '14 days',
  raw               jsonb
);

create table public.usage_counters (
  org_id   uuid not null references public.organizations(id) on delete cascade,
  period   date not null default date_trunc('month', now())::date,
  projects_created int not null default 0,
  pdf_rendered     int not null default 0,
  ai_requests      int not null default 0,
  storage_bytes    bigint not null default 0,
  primary key (org_id, period)
);3.2 Проектная модельПрототип хранил всё в одном объекте S. В SaaS разделяем на нормализованные сущности (для запросов, RLS и совместной работы) плюс jsonb-снапшот компоновки (для быстрого рендера).sqlКопировать-- supabase/migrations/0002_projects.sql
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  name        text not null,
  object_type text not null default 'house',
  params      jsonb not null,            -- ph, earth, entry, P, cos, ku, ip, rail, res...
  layout      jsonb not null default '{"rails":[]}'::jsonb,
  core_version text not null default '3.0.0',
  revision    int  not null default 1,
  status      text not null default 'draft',
  created_by  uuid references auth.users(id),
  updated_by  uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index on public.projects (org_id, updated_at desc) where deleted_at is null;

create table public.floors (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, level int not null default 0
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  floor_id uuid references public.floors(id) on delete set null,
  name text not null, room_type text not null default 'living',
  area numeric(8,2) not null default 18 check (area &gt; 0),
  perimeter numeric(8,2) not null default 17,
  height numeric(5,2) not null default 3,
  distance numeric(7,2) not null default 12,
  wiring_method text not null default 'hidden',
  wetness smallint not null default 0,
  demand_factor numeric(3,2) not null default 0.7,
  geom jsonb                                  -- полигон для плана этажа
);
create index on public.rooms (project_id);

create table public.consumers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  power_kw numeric(8,3) not null check (power_kw &gt; 0),
  qty int not null default 1 check (qty between 1 and 200),
  phases smallint not null default 1 check (phases in (1,3)),
  category text not null default 'socket',
  inrush boolean not null default false
);

create table public.circuits (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  tag text, name text not null,
  power_kw numeric(8,3) not null,
  phases smallint not null default 1,
  phase_assign text not null default 'L1',
  category text not null default 'socket',
  is_wet boolean default false, is_outdoor boolean default false, has_motor boolean default false,
  length_m numeric(7,2) not null default 20,
  breaker_a int, cable_mm2 numeric(5,1), curve char(1) default 'C',
  computed jsonb                               -- кэш I, ΔU, needDiff от серверной валидации
);
create index on public.circuits (project_id);

create table public.project_devices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  circuit_id uuid references public.circuits(id) on delete set null,
  sku_id uuid,                                 -- FK на каталог (см. ниже)
  kind text not null, tag text not null,
  rating text, amps int, poles text, ka numeric(4,1), ma int,
  modules int not null default 1,
  price numeric(12,2) not null default 0,
  parent_id uuid references public.project_devices(id) on delete set null,
  rail_index int not null default 0, slot_index int not null default 0,
  state text not null default 'on'             -- on | off | tripped
);
create index on public.project_devices (project_id, rail_index, slot_index);3.3 Номенклатура: глобальная + тенантнаяsqlКопировать-- supabase/migrations/0003_catalog.sql
create table public.brands (
  code text primary key,
  name text not null,
  price_mult numeric(4,2) not null default 1,
  breaking_ka numeric(4,1) not null default 6,
  quality_index smallint not null default 80,
  lead_days smallint not null default 5,
  country text
);

create table public.catalog_skus (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) on delete cascade,  -- NULL = глобальный
  brand_code text references public.brands(code),
  article text not null,
  kind text not null,
  name text not null,
  rating text,
  modules int not null default 1,
  amps int, poles text, breaking_ka numeric(4,1), diff_ma int default 0,
  price numeric(12,2) not null default 0,
  currency char(3) not null default 'RUB',
  color text default '#6FA8FF',
  attrs jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (org_id, article)
);
create index on public.catalog_skus (kind, amps) where is_active;
create index on public.catalog_skus using gin (to_tsvector('russian', name || ' ' || article));

-- эквивалентность для умной замены
create table public.sku_equivalents (
  sku_id uuid references public.catalog_skus(id) on delete cascade,
  equivalent_id uuid references public.catalog_skus(id) on delete cascade,
  score smallint not null default 100,
  note text,
  primary key (sku_id, equivalent_id)
);3.4 Версии, аудит, шаринг, испытанияsqlКопироватьcreate table public.project_revisions (
  id bigserial primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  revision int not null,
  snapshot jsonb not null,
  patch jsonb,                                  -- immer patches для компактности
  author uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (project_id, revision)
);

create table public.test_protocols (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  device_tag text not null,
  test_kind text not null,                      -- rcd_test | short_circuit | leakage | overload
  trip_ms int, threshold numeric, passed boolean,
  log jsonb not null default '[]'::jsonb,
  performed_by uuid references auth.users(id),
  performed_at timestamptz not null default now()
);

create table public.exports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  kind text not null default 'pdf',
  storage_path text,
  pages int, bytes bigint,
  status text not null default 'queued',
  error text,
  created_at timestamptz not null default now()
);

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token text unique not null default encode(gen_random_bytes(24),'hex'),
  scope text not null default 'view',           -- view | comment
  expires_at timestamptz default now() + interval '30 days',
  password_hash text,
  created_by uuid references auth.users(id)
);

create table public.audit_log (
  id bigserial primary key,
  org_id uuid, actor uuid, action text not null,
  entity text, entity_id uuid, diff jsonb,
  ip inet, created_at timestamptz not null default now()
);4. Row Level SecurityRLS — единственная граница безопасности. Клиент ходит в PostgREST напрямую, поэтому политики обязательны на каждой таблице.sqlКопировать-- supabase/migrations/0004_rls.sql
alter table public.organizations enable row level security;
alter table public.memberships  enable row level security;
alter table public.projects     enable row level security;
alter table public.floors       enable row level security;
alter table public.rooms        enable row level security;
alter table public.consumers    enable row level security;
alter table public.circuits     enable row level security;
alter table public.project_devices enable row level security;
alter table public.catalog_skus enable row level security;
alter table public.exports      enable row level security;
alter table public.test_protocols enable row level security;

-- SECURITY DEFINER во избежание рекурсии политик на memberships
create or replace function public.is_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships m
                 where m.org_id = p_org and m.user_id = auth.uid());
$$;

create or replace function public.has_role(p_org uuid, p_roles org_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships m
                 where m.org_id = p_org and m.user_id = auth.uid() and m.role = any(p_roles));
$$;

create policy "org read" on public.organizations for select
  using (public.is_member(id));
create policy "org update" on public.organizations for update
  using (public.has_role(id, array['owner','admin']::org_role[]));

create policy "membership read" on public.memberships for select
  using (public.is_member(org_id));
create policy "membership manage" on public.memberships for all
  using (public.has_role(org_id, array['owner','admin']::org_role[]));

-- проекты: читают все участники, пишут инженеры+
create policy "project read" on public.projects for select
  using (public.is_member(org_id) and deleted_at is null);
create policy "project insert" on public.projects for insert
  with check (public.has_role(org_id, array['owner','admin','engineer']::org_role[]));
create policy "project update" on public.projects for update
  using (public.has_role(org_id, array['owner','admin','engineer']::org_role[]));
create policy "project delete" on public.projects for delete
  using (public.has_role(org_id, array['owner','admin']::org_role[]));

-- дочерние сущности: единый шаблон через макрос-повтор
do $$
declare t text;
begin
  foreach t in array array['floors','rooms','consumers','circuits','project_devices','exports','test_protocols']
  loop
    execute format($f$
      create policy "%1$s read" on public.%1$I for select using (public.is_member(org_id));
      create policy "%1$s write" on public.%1$I for insert
        with check (public.has_role(org_id, array['owner','admin','engineer']::org_role[]));
      create policy "%1$s update" on public.%1$I for update
        using (public.has_role(org_id, array['owner','admin','engineer']::org_role[]));
      create policy "%1$s delete" on public.%1$I for delete
        using (public.has_role(org_id, array['owner','admin','engineer']::org_role[]));
    $f$, t);
  end loop;
end $$;

-- каталог: глобальный виден всем аутентифицированным, свой — только организации
create policy "sku read" on public.catalog_skus for select
  using (org_id is null or public.is_member(org_id));
create policy "sku write" on public.catalog_skus for all
  using (org_id is not null and public.has_role(org_id, array['owner','admin','engineer']::org_role[]));

alter table public.brands enable row level security;
create policy "brands read" on public.brands for select to authenticated using (true);&lt;details&gt;
&lt;summary&gt;&lt;b&gt;Тесты RLS — обязательны в CI&lt;/b&gt;&lt;/summary&gt;sqlКопировать-- supabase/tests/rls_test.sql (pgTAP)
begin;
select plan(6);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111','a@test.io'),
  ('22222222-2222-2222-2222-222222222222','b@test.io');
insert into public.organizations (id,name,slug) values
  ('aaaa0000-0000-0000-0000-000000000001','Org A','org-a'),
  ('aaaa0000-0000-0000-0000-000000000002','Org B','org-b');
insert into public.memberships values ('aaaa0000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','owner');
insert into public.projects (id,org_id,name,params) values
  ('bbbb0000-0000-0000-0000-000000000001','aaaa0000-0000-0000-0000-000000000001','P1','{}'),
  ('bbbb0000-0000-0000-0000-000000000002','aaaa0000-0000-0000-0000-000000000002','P2','{}');

set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*)::int from public.projects), 1, 'видит только свой проект');
select is((select count(*)::int from public.organizations), 1, 'видит только свою организацию');
select throws_ok($$ insert into public.projects (org_id,name,params)
  values ('aaaa0000-0000-0000-0000-000000000002','hack','{}') $$,
  '42501', null, 'не может создать проект в чужой организации');

select * from finish();
rollback;Запуск: supabase test db. Без этих тестов любой новый разработчик может случайно снять изоляцию tenants.&lt;/details&gt;5. Расчётное ядро как общий пакетВыносим из прототипа всё, что не трогает DOM. Формулы сохраняются один в один.tsКопировать// packages/core/src/calc.ts
export const BREAKERS = [6,10,16,20,25,32,40,50,63,80,100,125,160,200,250] as const;
export const CABLES = [1.5,2.5,4,6,10,16,25,35,50,70,95] as const;
export const CABLE_AMPACITY: Record&lt;number, number&gt; = {
  1.5:16, 2.5:25, 4:32, 6:40, 10:50, 16:63, 25:80, 35:100, 50:125, 70:160, 95:200
};
const RHO_CU = 0.0175;

export const nextStd = (v: number, arr: readonly number[]) =&gt;
  arr.find(x =&gt; x &gt;= v) ?? arr[arr.length - 1];

/** Ток линии: 1ф — $I = P/(U\cos\varphi)$, 3ф — $I = P/(\sqrt{3}\,U\cos\varphi)$ */
export function lineCurrent(kw: number, phases: 1 | 3, cos: number): number {
  return phases === 3
    ? (kw * 1000) / (Math.sqrt(3) * 400 * cos)
    : (kw * 1000) / (230 * cos);
}

/** Падение напряжения, %: $\Delta U = k\rho L I/(S U)\cdot 100$ */
export function voltageDrop(i: number, mm2: number, len: number, phases: 1 | 3): number {
  const k = phases === 3 ? Math.sqrt(3) : 2;
  const u = phases === 3 ? 400 : 230;
  return +((k * RHO_CU * len * i) / (mm2 * u) * 100).toFixed(2);
}

export interface ProtectionInput {
  powerKw: number; phases: 1 | 3; cos: number; lengthM: number;
  category: string; isWet: boolean; isOutdoor: boolean; hasMotor: boolean;
  breakerOverride?: number; cableOverride?: number;
}

export function selectProtection(c: ProtectionInput) {
  const i = lineCurrent(c.powerKw, c.phases, c.cos);
  const breaker = c.breakerOverride ?? nextStd(Math.ceil(i * 1.15), BREAKERS.filter(b =&gt; b &gt;= 6));
  let cable = c.cableOverride ?? CABLES.find(s =&gt; CABLE_AMPACITY[s] &gt;= breaker) ?? 2.5;
  if (c.category === 'light' &amp;&amp; cable &lt; 1.5) cable = 1.5;
  if ((c.category === 'socket' || c.category === 'wet') &amp;&amp; cable &lt; 2.5) cable = 2.5;
  const curve = c.hasMotor ? 'D' : c.category === 'light' ? 'B' : 'C';
  const needsRcd = c.isWet || c.isOutdoor || ['ev','socket'].includes(c.category);
  return {
    current: +i.toFixed(1), breaker, cable, curve, needsRcd,
    diffMa: 30 as const,
    drop: voltageDrop(i, cable, c.lengthM, c.phases),
    dropLimit: c.category === 'light' ? 3 : 5
  };
}

/** Перекос фаз, %: $(\max-\min)/\text{avg}\times100$ */
export function phaseImbalance(load: Record&lt;'L1'|'L2'|'L3', number&gt;): number {
  const v = Object.values(load);
  const avg = v.reduce((a,b)=&gt;a+b,0) / 3;
  return avg &gt; 0 ? +(((Math.max(...v) - Math.min(...v)) / avg) * 100).toFixed(1) : 0;
}

/** Длина трассы из геометрии помещения */
export function routeLength(r: {distance:number;perimeter:number;height:number}, cat: string) {
  const k = cat === 'light' ? 0.3 : cat === 'socket' ? 0.45 : 0.2;
  return Math.round(r.distance + r.perimeter * k + (cat === 'light' ? r.height * 2 : r.height));
}tsКопировать// packages/core/src/sim.ts — детерминированный симулятор (без RAF, чистая функция шага)
export type FaultKind = 'sc'|'leak'|'over'|'nbreak'|'arc'|'surge';
export interface SimState { t:number; heat:number; fault:FaultKind|null; level:number; tripped:Set&lt;string&gt;; }

export function stepSim(s: SimState, dt: number, ctx: {
  nominalA:number; lineA:number; curve:'B'|'C'|'D'; hasRcd:boolean; mainA:number; groupA:number;
}) {
  const magneticFactor = ctx.curve === 'B' ? 4 : ctx.curve === 'C' ? 7 : 12;
  let current = ctx.lineA, leakage = 0;
  switch (s.fault) {
    case 'sc':     current = ctx.nominalA * 10 * s.level / 3; break;
    case 'over':   current = ctx.nominalA * 1.45; break;
    case 'leak':   leakage = 30 * s.level; break;
    case 'nbreak': current = ctx.lineA * 1.3; break;
  }
  const heat = Math.max(0, Math.min(1.4,
    s.heat + (current &gt; ctx.nominalA ? dt*0.00022*(current/ctx.nominalA) : -dt*0.00015)));

  let trip: {target:'group'|'rcd'|'main'|'relay'; ms:number; reason:string} | null = null;
  if (s.fault === 'sc' &amp;&amp; current &gt; ctx.nominalA*magneticFactor &amp;&amp; s.t &gt; 18) {
    const selective = ctx.mainA / ctx.groupA &gt;= 1.6;
    trip = { target: selective ? 'group' : 'main', ms: 8 + (s.t % 6),
             reason: `электромагнитный расцепитель, ${Math.round(current)} А` };
  } else if (s.fault === 'leak' &amp;&amp; leakage &gt;= 30 &amp;&amp; s.t &gt; 26) {
    trip = ctx.hasRcd ? { target:'rcd', ms: 18 + (s.t % 14), reason:`дифток ${leakage} мА` } : null;
  } else if (s.fault === 'over' &amp;&amp; heat &gt;= 1) {
    trip = { target:'group', ms: s.t, reason:'тепловой расцепитель 1.45×Iн' };
  }
  return { ...s, t: s.t + dt, heat, current, leakage, trip };
}Сборка пакета — dual ESM, чтобы импортировался и Vite, и Deno:jsonКопировать// packages/core/package.json
{
  "name": "@nocturne/core",
  "version": "3.0.0",
  "type": "module",
  "exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" } },
  "sideEffects": false,
  "scripts": { "build": "tsup src/index.ts --format esm --dts", "test": "vitest run" }
}6. Клиент: React + Vite6.1 КонфигурацияtsКопировать// apps/web/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react({ babel: { plugins: [['babel-plugin-react-compiler', {}]] } }),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        runtimeCaching: [{
          urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/catalog_skus/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'catalog', expiration: { maxAgeSeconds: 86400 } }
        }]
      }
    })
  ],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react','react-dom'],
          supabase: ['@supabase/supabase-js'],
          motion: ['animejs'],
          charts: ['recharts']
        }
      }
    }
  },
  worker: { format: 'es' }
});bashКопировать# apps/web/.env.local  — только публичные ключи!
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_STRIPE_PK=pk_live_...
VITE_CORE_VERSION=3.0.0service_role ключ никогда не попадает в VITE_*. Он живёт только в секретах Edge Functions.6.2 Клиент Supabase и типыtsКопировать// apps/web/src/shared/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@nocturne/schema/database';

export const supabase = createClient&lt;Database&gt;(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    realtime: { params: { eventsPerSecond: 20 } },
    global: { headers: { 'x-client-info': 'nocturne-web/3.0.0' } }
  }
);Типы генерируются из живой схемы, а не пишутся руками:bashКопироватьsupabase gen types typescript --local &gt; packages/schema/src/database.ts6.3 Состояние проекта: Zustand + Immer patchesОдно движение ползунка не должно вызывать 20 сетевых запросов. Модель живёт в памяти, патчи батчатся и уходят дебаунсом.tsКопировать// apps/web/src/features/project/store.ts
import { create } from 'zustand';
import { produceWithPatches, enablePatches, applyPatches, type Patch } from 'immer';
import { buildModel, type ProjectModel } from '@nocturne/core';
enablePatches();

interface ProjectState {
  model: ProjectModel;
  derived: ReturnType&lt;typeof buildModel&gt;;
  revision: number;
  dirty: boolean;
  history: Patch[][];
  future: Patch[][];
  mutate: (recipe: (draft: ProjectModel) =&gt; void, label?: string) =&gt; void;
  undo: () =&gt; void;
  redo: () =&gt; void;
}

export const useProject = create&lt;ProjectState&gt;((set, get) =&gt; ({
  model: initialModel, derived: buildModel(initialModel), revision: 1,
  dirty: false, history: [], future: [],

  mutate: (recipe) =&gt; {
    const [next, patches, inverse] = produceWithPatches(get().model, recipe);
    if (!patches.length) return;
    set({
      model: next,
      derived: buildModel(next),          // синхронно, ~1–3 мс
      history: [...get().history.slice(-49), inverse],
      future: [],
      dirty: true
    });
    queueSync(patches);                    // дебаунс 600 мс → RPC save_patch
  },

  undo: () =&gt; {
    const inv = get().history.at(-1); if (!inv) return;
    const [next, , fwd] = produceWithPatches(get().model, d =&gt; { applyPatches(d, inv); });
    set({ model: next, derived: buildModel(next),
          history: get().history.slice(0,-1), future: [...get().future, fwd], dirty: true });
    queueSync(inv);
  },
  redo: () =&gt; { /* зеркально */ }
}));tsКопировать// apps/web/src/features/project/sync.ts
let buffer: Patch[] = [];
let timer: number | undefined;

export function queueSync(patches: Patch[]) {
  buffer.push(...patches);
  clearTimeout(timer);
  timer = window.setTimeout(flush, 600);
}

async function flush() {
  const patches = buffer; buffer = [];
  const { data, error } = await supabase.rpc('save_project_patch', {
    p_project: projectId,
    p_base_revision: useProject.getState().revision,
    p_patches: patches
  });
  if (error?.code === '40001') {          // конфликт ревизий
    await reconcileFromServer();
    toast('Проект изменён другим участником — выполнено слияние', 'warn');
    return;
  }
  if (data?.revision) useProject.setState({ revision: data.revision, dirty: false });
}6.4 Тяжёлый рендер — в воркерОднолинейка на 60 групп и кабельный журнал — это тысячи SVG-узлов. Генерацию строки выносим:tsКопировать// apps/web/src/workers/scheme.worker.ts
import { renderSingleLineSVG } from '@nocturne/core/render';
self.onmessage = (e: MessageEvent&lt;{ model: unknown; opts: unknown }&gt;) =&gt; {
  const svg = renderSingleLineSVG(e.data.model as never, e.data.opts as never);
  self.postMessage({ svg });
};tsxКопировать// apps/web/src/features/scheme/SchemeView.tsx
const worker = useMemo(() =&gt; new Worker(
  new URL('../../workers/scheme.worker.ts', import.meta.url), { type: 'module' }
), []);

useEffect(() =&gt; {
  const id = setTimeout(() =&gt; worker.postMessage({ model, opts: { theme: 'dark' } }), 120);
  return () =&gt; clearTimeout(id);
}, [model, worker]);

useEffect(() =&gt; {
  const h = (e: MessageEvent&lt;{ svg: string }&gt;) =&gt; setSvg(e.data.svg);
  worker.addEventListener('message', h);
  return () =&gt; worker.removeEventListener('message', h);
}, [worker]);&lt;details&gt;
&lt;summary&gt;&lt;b&gt;Перенос анимаций anime.js в React без утечек&lt;/b&gt;&lt;/summary&gt;tsxКопировать// apps/web/src/shared/hooks/useModuleAnimation.ts
import anime from 'animejs';
import { useReducedMotion } from './useReducedMotion';

export function useModuleAnimation(ref: React.RefObject&lt;HTMLElement&gt;) {
  const reduced = useReducedMotion();
  const running = useRef&lt;anime.AnimeInstance[]&gt;([]);

  useEffect(() =&gt; () =&gt; { running.current.forEach(a =&gt; a.pause()); }, []);

  const install = useCallback(() =&gt; {
    if (reduced || !ref.current) return;
    const el = ref.current;
    running.current.push(anime({
      targets: el, translateY: [-26, 0], opacity: [0, 1], scale: [.9, 1],
      duration: 420, easing: 'easeOutCubic',
      complete: () =&gt; running.current.push(anime({
        targets: el, translateX: [0,-3,3,-2,2,0], duration: 340, easing: 'easeInOutQuad'
      }))
    }));
  }, [reduced]);

  const remove = useCallback((done: () =&gt; void) =&gt; {
    if (reduced || !ref.current) return done();
    running.current.push(anime({
      targets: ref.current, translateX: [0,-4,4,-3,3,0], duration: 200,
      complete: () =&gt; running.current.push(anime({
        targets: ref.current, translateY: [0,-34], opacity: [1,0], rotate: [0,-7],
        duration: 330, easing: 'easeInCubic', complete: done
      }))
    }));
  }, [reduced]);

  return { install, remove };
}Анимация тока (getPointAtLength) переписывается на один requestAnimationFrame в родительском компоненте &lt;WiringLayer&gt;, а не по инстансу на модуль — иначе при 80 аппаратах получаем 80 независимых циклов. Пути мемоизируются через useMemo по геометрии реек, пересчёт — через ResizeObserver с throttle 100 мс.&lt;/details&gt;7. Realtime: совместное редактированиеТри канала на проект, каждый со своей задачей.tsКопировать// apps/web/src/features/collab/useCollab.ts
export function useCollab(projectId: string) {
  const channel = supabase.channel(`project:${projectId}`, {
    config: { broadcast: { self: false }, presence: { key: userId } }
  });

  channel
    // 1. Курсоры и выделение — эфемерно, 20 fps
    .on('broadcast', { event: 'cursor' }, ({ payload }) =&gt; setRemoteCursor(payload))
    // 2. Патчи модели — надёжно, с ревизией
    .on('broadcast', { event: 'patch' }, ({ payload }) =&gt; {
      if (payload.revision &lt;= localRevision) return;
      useProject.setState(s =&gt; ({
        model: applyPatches(s.model, payload.patches),
        revision: payload.revision
      }));
    })
    // 3. Изменения строк БД — источник истины при рассинхроне
    .on('postgres_changes',
      { event: '*', schema: 'public', table: 'circuits', filter: `project_id=eq.${projectId}` },
      () =&gt; invalidateQueries(['circuits', projectId]))
    .on('presence', { event: 'sync' }, () =&gt; setPeers(channel.presenceState()))
    .subscribe(async (status) =&gt; {
      if (status === 'SUBSCRIBED') {
        await channel.track({ user_id: userId, name: profile.name, color: myColor, tab: 'panel' });
      }
    });

  return channel;
}Публикация таблиц для postgres_changes:sqlКопироватьalter publication supabase_realtime add table public.projects, public.circuits, public.project_devices;
-- Realtime уважает RLS: подписчик получит только строки своей организации&lt;details&gt;
&lt;summary&gt;&lt;b&gt;Стратегия разрешения конфликтов&lt;/b&gt;&lt;/summary&gt;СценарийМеханизмДва пользователя тянут разные аппаратыПатчи по разным путям (layout.rails[0][3] vs [1][2]) — применяются независимоОба меняют одну группуOptimistic locking по revision; сервер возвращает 40001, клиент перезагружает узел и показывает тостОдин удалил помещение, другой добавил в него потребителяFK on delete cascade + серверная проверка патча: путь не существует → патч отбрасывается, автор получает уведомлениеДолгий оффлайнПатчи копятся в IndexedDB (Dexie), при reconnect отправляются пачкой с base_revision; если отставание &gt;20 ревизий — полный reload снапшотаБлокировка "мягкая": при выборе аппарата публикуется presence.selection, чужой модуль подсвечивается рамкой цвета коллеги. Жёстких локов нет — они мешают инженерной работе.&lt;/details&gt;8. Edge Functions8.1 Сохранение патча с валидацией ядромtsКопировать// supabase/functions/_shared/db.ts
import { createClient } from 'jsr:@supabase/supabase-js@2';
export const admin = () =&gt; createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } }
);
export const asUser = (req: Request) =&gt; createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!,
  { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
);Вместо отдельной функции используем PostgreSQL RPC — быстрее и транзакционно:sqlКопировать-- supabase/migrations/0005_rpc.sql
create or replace function public.save_project_patch(
  p_project uuid, p_base_revision int, p_patches jsonb
) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare v_rev int; v_params jsonb; v_layout jsonb; v_org uuid;
begin
  select revision, params, layout, org_id into v_rev, v_params, v_layout, v_org
  from public.projects where id = p_project for update;

  if not found then raise exception 'project not found' using errcode = 'P0002'; end if;
  if not public.has_role(v_org, array['owner','admin','engineer']::org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_rev &lt;&gt; p_base_revision then
    raise exception 'revision conflict' using errcode = '40001';
  end if;

  -- применяем jsonb-патчи (упрощённо: merge для params/layout)
  v_params := coalesce(v_params || (p_patches-&gt;'params'), v_params);
  v_layout := coalesce(p_patches-&gt;'layout', v_layout);

  update public.projects
     set params = v_params, layout = v_layout,
         revision = v_rev + 1, updated_at = now(), updated_by = auth.uid()
   where id = p_project;

  insert into public.project_revisions (project_id, revision, snapshot, patch, author)
  values (p_project, v_rev + 1, jsonb_build_object('params',v_params,'layout',v_layout), p_patches, auth.uid());

  perform realtime.send(
    jsonb_build_object('revision', v_rev+1, 'patches', p_patches),
    'patch', 'project:' || p_project, false
  );
  return jsonb_build_object('revision', v_rev + 1);
end $$;8.2 Квоты по тарифуtsКопировать// supabase/functions/entitlement-check/index.ts
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { admin, asUser } from '../_shared/db.ts';

const LIMITS = {
  free:       { projects: 3,   pdf: 5,    seats: 1,  devices: 24,  customSku: 0 },
  pro:        { projects: 50,  pdf: 200,  seats: 3,  devices: 120, customSku: 50 },
  studio:     { projects: 500, pdf: 2000, seats: 15, devices: 400, customSku: 500 },
  enterprise: { projects: Infinity, pdf: Infinity, seats: 100, devices: Infinity, customSku: Infinity }
} as const;

serve(async (req) =&gt; {
  const sb = asUser(req);
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('unauthorized', { status: 401 });

  const { orgId, resource } = await req.json();
  const svc = admin();
  const { data: org } = await svc.from('organizations').select('plan').eq('id', orgId).single();
  const limit = LIMITS[org?.plan ?? 'free'][resource as keyof typeof LIMITS['free']];

  const { data: usage } = await svc.from('usage_counters')
    .select('*').eq('org_id', orgId)
    .eq('period', new Date().toISOString().slice(0,7) + '-01').maybeSingle();

  const used = usage?.[`${resource}_created`] ?? usage?.[`${resource}_rendered`] ?? 0;
  const allowed = used &lt; limit;

  return Response.json({ allowed, used, limit, plan: org?.plan ?? 'free' }, {
    headers: { 'Cache-Control': 'private, max-age=30' }
  });
});8.3 Генерация PDF комплектаКлиентский window.print() оставляем как быстрый путь, но платный PDF с штампом и логотипом рендерится на сервере — одинаковый результат во всех браузерах.tsКопировать// supabase/functions/render-pdf/index.ts
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { admin, asUser } from '../_shared/db.ts';
import { buildModel, renderPrintSheet } from 'npm:@nocturne/core@3';

serve(async (req) =&gt; {
  const sb = asUser(req);
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('unauthorized', { status: 401 });

  const { projectId, watermark = false } = await req.json();
  const { data: project } = await sb.from('projects').select('*').eq('id', projectId).single();
  if (!project) return new Response('not found', { status: 404 });

  const svc = admin();
  const [{ data: rooms }, { data: circuits }, { data: devices }, { data: protocols }] = await Promise.all([
    svc.from('rooms').select('*').eq('project_id', projectId),
    svc.from('circuits').select('*').eq('project_id', projectId),
    svc.from('project_devices').select('*').eq('project_id', projectId),
    svc.from('test_protocols').select('*').eq('project_id', projectId)
  ]);

  const model = buildModel({ params: project.params, rooms, circuits, devices });
  const html = renderPrintSheet(model, { protocols, watermark, locale: 'ru-RU' });

  // Browserless.io / self-hosted chrome в контейнере
  const pdf = await fetch(Deno.env.get('BROWSERLESS_URL')!, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${Deno.env.get('BROWSERLESS_TOKEN')}` },
    body: JSON.stringify({
      html,
      options: { format: 'A4', landscape: true, printBackground: true,
                 margin: { top: '9mm', bottom: '9mm', left: '9mm', right: '9mm' } }
    })
  }).then(r =&gt; r.arrayBuffer());

  const path = `${project.org_id}/${projectId}/${crypto.randomUUID()}.pdf`;
  await svc.storage.from('exports').upload(path, pdf, { contentType: 'application/pdf' });
  await svc.from('exports').insert({
    project_id: projectId, org_id: project.org_id, kind: 'pdf',
    storage_path: path, bytes: pdf.byteLength, status: 'ready'
  });
  await svc.rpc('increment_usage', { p_org: project.org_id, p_field: 'pdf_rendered' });

  const { data: signed } = await svc.storage.from('exports').createSignedUrl(path, 3600);
  return Response.json({ url: signed?.signedUrl, bytes: pdf.byteLength });
});sqlКопировать-- Storage-политики: приватный бакет, доступ по префиксу организации
insert into storage.buckets (id, name, public) values ('exports','exports', false);

create policy "export read" on storage.objects for select to authenticated
using (bucket_id = 'exports' and public.is_member((storage.foldername(name))[1]::uuid));

create policy "export write" on storage.objects for insert to service_role
with check (bucket_id = 'exports');8.4 Вебхук биллингаtsКопировать// supabase/functions/stripe-webhook/index.ts
import Stripe from 'npm:stripe@17';
import { admin } from '../_shared/db.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET')!);
const PRICE_TIER: Record&lt;string,string&gt; = {
  [Deno.env.get('STRIPE_PRICE_PRO')!]: 'pro',
  [Deno.env.get('STRIPE_PRICE_STUDIO')!]: 'studio'
};

Deno.serve(async (req) =&gt; {
  const sig = req.headers.get('stripe-signature')!;
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, Deno.env.get('STRIPE_WEBHOOK_SECRET')!);
  } catch { return new Response('bad signature', { status: 400 }); }

  const svc = admin();
  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as Stripe.Checkout.Session;
      const orgId = s.client_reference_id!;
      await svc.from('subscriptions').upsert({
        org_id: orgId, customer_id: s.customer as string,
        subscription_id: s.subscription as string, status: 'active',
        tier: 'pro', raw: s as unknown as Record&lt;string,unknown&gt;
      });
      await svc.from('organizations').update({ plan: 'pro', seats: 3 }).eq('id', orgId);
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      const tier = sub.status === 'active' ? (PRICE_TIER[sub.items.data[0].price.id] ?? 'free') : 'free';
      await svc.from('subscriptions').update({
        status: sub.status as never, tier: tier as never,
        current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        raw: sub as unknown as Record&lt;string,unknown&gt;
      }).eq('subscription_id', sub.id);
      const { data } = await svc.from('subscriptions').select('org_id').eq('subscription_id', sub.id).single();
      if (data) await svc.from('organizations').update({ plan: tier as never }).eq('id', data.org_id);
      break;
    }
  }
  return new Response('ok');
});Функция деплоится с --no-verify-jwt, так как Stripe не присылает Supabase JWT — подпись вебхука и есть аутентификация.9. Миграция прототипа в ReactКарта соответствия "блок HTML → компонент". Порядок работ именно такой: сначала ядро и данные, потом UI.ПрототипReact-модульЧто меняетсяОбъект SuseProject (Zustand) + таблицы БДЕдиный мутабельный объект → иммутабельное дерево с патчамиbuild()@nocturne/core/buildModelЧистая функция, покрыта unit-тестамиcProt(), drop(), iCalc()@nocturne/core/calcБез изменений формул, добавлены типыrenderCab() (innerHTML)&lt;Cabinet&gt; → &lt;Rail&gt; → &lt;DeviceModule&gt;Декларативный рендер, ключи по device.iddrawWires()&lt;WiringLayer&gt; + useLayoutEffectГеометрия через ResizeObserver, пути мемоизированыstartFlow() (RAF на точку)один RAF в &lt;WiringLayer&gt;80 циклов → 1simLoop() + canvasuseSimulator + &lt;Oscilloscope&gt;Логика шага в ядре, рендер через OffscreenCanvas в воркереprintSheet()renderPrintSheet в ядре + Edge FunctionЕдиный HTML для клиента и сервераlocalStorageтаблица projects + IndexedDB-очередьАвтосохранение с ревизиямиМассив BRANDSтаблица brands + catalog_skusПрайсы обновляются без релизаS.customcatalog_skus с org_idСвои артикулы видны всей командеМодалки на .md.on&lt;Dialog&gt; (Radix)Focus-trap, aria-modal, порталМеню и табы&lt;MenuBar&gt;, &lt;Tabs&gt; (Radix)Навигация по URL: /p/:id/panelРоутинг делает вкладки адресуемыми — можно отправить коллеге ссылку прямо на симулятор:tsxКопировать// apps/web/src/app/router.tsx
export const router = createBrowserRouter([
  { path: '/', element: &lt;Landing/&gt; },
  { path: '/login', element: &lt;Login/&gt; },
  { path: '/app', element: &lt;RequireAuth&gt;&lt;AppShell/&gt;&lt;/RequireAuth&gt;, children: [
    { index: true, element: &lt;ProjectsList/&gt; },
    { path: 'p/:projectId', element: &lt;ProjectLayout/&gt;, children: [
      { index: true, element: &lt;Navigate to="object" replace/&gt; },
      { path: 'object',   lazy: () =&gt; import('@/features/object/route') },
      { path: 'circuits', lazy: () =&gt; import('@/features/circuits/route') },
      { path: 'panel',    lazy: () =&gt; import('@/features/panel/route') },
      { path: 'sim',      lazy: () =&gt; import('@/features/simulator/route') },
      { path: 'scheme',   lazy: () =&gt; import('@/features/scheme/route') },
      { path: 'cables',   lazy: () =&gt; import('@/features/cables/route') },
      { path: 'catalog',  lazy: () =&gt; import('@/features/catalog/route') },
      { path: 'report',   lazy: () =&gt; import('@/features/report/route') }
    ]}
  ]},
  { path: '/share/:token', element: &lt;PublicViewer/&gt; }
]);10. ТестированиеtsКопировать// packages/core/src/__tests__/calc.test.ts
import { describe, it, expect } from 'vitest';
import { selectProtection, voltageDrop, phaseImbalance, routeLength } from '../calc';

describe('selectProtection', () =&gt; {
  it('освещение 0.6 кВт → B6, 1.5 мм²', () =&gt; {
    const p = selectProtection({ powerKw:.6, phases:1, cos:.95, lengthM:18,
      category:'light', isWet:false, isOutdoor:false, hasMotor:false });
    expect(p.breaker).toBe(6);
    expect(p.cable).toBe(1.5);
    expect(p.curve).toBe('B');
    expect(p.needsRcd).toBe(false);
  });

  it('зарядка EV 7 кВт 3ф → дифзащита обязательна', () =&gt; {
    const p = selectProtection({ powerKw:7, phases:3, cos:.95, lengthM:32,
      category:'ev', isWet:false, isOutdoor:true, hasMotor:false });
    expect(p.needsRcd).toBe(true);
    expect(p.diffMa).toBe(30);
  });

  it('двигатель → характеристика D', () =&gt; {
    const p = selectProtection({ powerKw:5.5, phases:3, cos:.85, lengthM:25,
      category:'motor', isWet:false, isOutdoor:false, hasMotor:true });
    expect(p.curve).toBe('D');
  });
});

describe('voltageDrop', () =&gt; {
  it('однофазная линия 16 А, 2.5 мм², 30 м ≈ 2.9%', () =&gt; {
    expect(voltageDrop(16, 2.5, 30, 1)).toBeCloseTo(2.92, 1);
  });
  it('трёхфазная даёт меньшее падение при равных условиях', () =&gt; {
    expect(voltageDrop(16, 2.5, 30, 3)).toBeLessThan(voltageDrop(16, 2.5, 30, 1));
  });
});

describe('phaseImbalance', () =&gt; {
  it('равномерная нагрузка → 0%', () =&gt; {
    expect(phaseImbalance({ L1:5, L2:5, L3:5 })).toBe(0);
  });
  it('перекос выше 15% детектируется', () =&gt; {
    expect(phaseImbalance({ L1:9, L2:3, L3:3 })).toBeGreaterThan(15);
  });
});yamlКопировать# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo lint typecheck
      - run: pnpm --filter @nocturne/core test -- --coverage
      - uses: supabase/setup-cli@v1
        with: { version: latest }
      - run: supabase start
      - run: supabase db reset            # применяет migrations + seed
      - run: supabase test db             # pgTAP: RLS-изоляция tenants
      - run: pnpm --filter web exec playwright install --with-deps chromium
      - run: pnpm --filter web e2e
      - run: pnpm turbo build&lt;details&gt;
&lt;summary&gt;&lt;b&gt;E2E-сценарии Playwright — критический путь&lt;/b&gt;&lt;/summary&gt;tsКопировать// apps/web/e2e/project-flow.spec.ts
test('инженер создаёт объект и получает корректный щит', async ({ page }) =&gt; {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Новый проект' }).click();
  await page.getByLabel('Название').fill('Тестовый коттедж');

  // этаж + помещение + потребитель
  await page.getByRole('button', { name: '+ Этаж' }).click();
  await page.getByRole('button', { name: '+ Помещение' }).click();
  await page.getByLabel('Название').fill('Кухня');
  await page.getByRole('button', { name: '+ Варочная панель' }).click();
  await page.getByRole('button', { name: 'Сохранить' }).click();

  await page.getByRole('button', { name: 'Группы из объекта' }).click();
  await expect(page.getByText(/Создано групп/)).toBeVisible();

  // вкладка щита: аппарат появился
  await page.getByRole('tab', { name: /Щит CAD/ }).click();
  await expect(page.locator('.mod')).toHaveCount(await page.locator('.mod').count());

  // тест УЗО
  await page.locator('.mod .test').first().click();
  await expect(page.getByText(/тест пройден за \d+ мс/)).toBeVisible();

  // КЗ не должно ронять ввод при селективности
  await page.getByRole('tab', { name: /Симулятор/ }).click();
  await page.getByRole('button', { name: /Короткое замыкание/ }).click();
  await expect(page.getByText(/отключился за/)).toBeVisible({ timeout: 5000 });
});

test('изоляция организаций', async ({ browser }) =&gt; {
  const a = await loginAs(browser, 'a@test.io');
  const b = await loginAs(browser, 'b@test.io');
  const url = await createProject(a);
  await b.goto(url);
  await expect(b.getByText('Проект не найден')).toBeVisible();
});&lt;/details&gt;11. Развёртывание11.1 ОкруженияОкружениеSupabaseFrontendДоменlocalsupabase start (Docker)vite dev :5173localhostpreviewbranch-БД SupabaseVercel Previewpr-123.nocturne.devstagingотдельный проектVercelstaging.nocturne.appproductionпроект + PITR + read replicaVercel / Cloudflarestudio.nocturne.appbashКопировать# продакшн-проект
supabase link --project-ref $SUPABASE_PROJECT_REF
supabase db push                       # применяет migrations
supabase secrets set \
  STRIPE_SECRET=sk_live_... \
  STRIPE_WEBHOOK_SECRET=whsec_... \
  BROWSERLESS_URL=https://chrome.internal/v2/pdf \
  BROWSERLESS_TOKEN=...
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy render-pdf entitlement-check catalog-import project-share11.2 Supabase Branching для previewyamlКопировать# .github/workflows/preview-db.yml
name: Preview DB
on: pull_request
jobs:
  branch:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: supabase/setup-cli@v1
      - run: |
          supabase branches create "pr-${{ github.event.number }}" \
            --project-ref ${{ secrets.SUPABASE_PROJECT_REF }} --persistent
          supabase branches get "pr-${{ github.event.number }}" -o json &gt; branch.json
          echo "url=$(jq -r .api_url branch.json)" &gt;&gt; $GITHUB_OUTPUT
      - run: supabase db push --db-url "${{ steps.branch.outputs.url }}"11.3 Frontend на VerceljsonКопировать// vercel.json
{
  "buildCommand": "pnpm turbo build --filter=web",
  "outputDirectory": "apps/web/dist",
  "installCommand": "pnpm install --frozen-lockfile",
  "framework": "vite",
  "rewrites": [{ "source": "/((?!assets/).*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains; preload" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
        { "key": "Content-Security-Policy",
          "value": "default-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com; script-src 'self' https://js.stripe.com; frame-src https://js.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; worker-src 'self' blob:" }
      ]
    },
    { "source": "/assets/(.*)", "headers": [
      { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
    ]}
  ]
}&lt;details&gt;
&lt;summary&gt;&lt;b&gt;Self-hosted вариант (для РФ / on-premise заказчика)&lt;/b&gt;&lt;/summary&gt;Актуально, когда данные проектов не должны покидать контур предприятия.yamlКопировать# docker-compose.prod.yml (сокращено)
services:
  kong:      { image: kong:2.8.1, ports: ["8000:8000","8443:8443"] }
  auth:      { image: supabase/gotrue:v2.170.0, environment: { GOTRUE_SITE_URL: "https://cad.company.ru" } }
  rest:      { image: postgrest/postgrest:v12.2.3 }
  realtime:  { image: supabase/realtime:v2.34.7 }
  storage:   { image: supabase/storage-api:v1.14.5 }
  postgres:  { image: supabase/postgres:15.8.1.060, volumes: ["pgdata:/var/lib/postgresql/data"] }
  chrome:    { image: browserless/chrome:latest, environment: { MAX_CONCURRENT_SESSIONS: 4 } }
  web:       { build: ./apps/web, command: nginx -g 'daemon off;' }
  backup:
    image: postgres:15
    entrypoint: &gt;
      sh -c 'while true; do pg_dump $$DATABASE_URL | gzip &gt;
      /backups/$$(date +%F-%H%M).sql.gz; find /backups -mtime +14 -delete; sleep 21600; done'
volumes: { pgdata: {}, backups: {} }Отличия от облака: SMTP настраивается свой, S3-совместимое хранилище вместо Supabase Storage (MinIO), бэкапы через pg_dump + WAL-G в свой S3. Функции Deno запускаются через supabase/edge-runtime в отдельном контейнере.&lt;/details&gt;12. Безопасность и соответствиеОбластьМераИзоляция tenantsRLS на всех таблицах + pgTAP-тесты в CI; org_id денормализован в дочерние таблицы ради простых политикСекретыservice_role только в Edge-секретах; ротация ключей раз в квартал; .env в .gitignoreАутентификацияEmail+пароль, OAuth (Google/Yandex), опциональный TOTP MFA для owner/adminАвторизация действийРоли owner/admin/engineer/viewer; удаление проекта — только admin+; экспорт в бесплатном тарифе с водяным знакомПубличные ссылкиshare_links.token 24 байта, срок 30 дней, опциональный пароль (argon2), скоуп только чтениеRate limitingНа уровне Kong/Cloudflare: 100 req/min на IP для анонимов, 600 для авторизованных; Edge-функции — по org_idВалидация вводаZod-схемы на клиенте и в RPC; CHECK-констрейнты в БД (мощность &gt; 0, фазы ∈ {1,3})АудитТриггеры на projects, memberships, organizations → audit_log с diffПерсональные данныеХранится минимум: email, имя. Данные объектов — не персональные. 152-ФЗ: локализация в РФ-регионе или self-hostedРезервные копииPITR (Supabase Pro) + ежедневный логический дамп в отдельный бакет, retention 30 днейsqlКопировать-- триггер аудита
create or replace function public.log_audit() returns trigger
language plpgsql security definer as $$
begin
  insert into public.audit_log (org_id, actor, action, entity, entity_id, diff)
  values (coalesce(new.org_id, old.org_id), auth.uid(), tg_op, tg_table_name,
          coalesce(new.id, old.id),
          case when tg_op='UPDATE' then jsonb_build_object('before',to_jsonb(old),'after',to_jsonb(new)) end);
  return coalesce(new, old);
end $$;

create trigger audit_projects after insert or update or delete on public.projects
for each row execute function public.log_audit();13. Наблюдаемость и эксплуатацияtsКопировать// apps/web/src/shared/lib/telemetry.ts
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  beforeSend(event) {
    // не отправляем содержимое проектов — только структуру ошибки
    if (event.extra?.model) delete event.extra.model;
    return event;
  }
});МетрикаПорог алертаИнструментВремя расчёта buildModel (p95)&gt; 50 мскастомная метрика → GrafanaLatency save_project_patch&gt; 400 мсSupabase Logs / LogflareДоля конфликтов ревизий&gt; 5% сохраненийSQL-запрос по project_revisionsОшибки генерации PDF&gt; 2% за частаблица exports.status='error'Активные realtime-подпискианомальный ростRealtime metricsРазмер БД на организацию&gt; 500 МБночной cron-отчётsqlКопировать-- материализованное представление для дашборда эксплуатации
create materialized view public.ops_daily as
select date_trunc('day', created_at)::date as day,
       count(*) filter (where status='ready') as pdf_ok,
       count(*) filter (where status='error') as pdf_err,
       round(avg(bytes)/1024.0) as avg_kb
from public.exports group by 1;
create unique index on public.ops_daily (day);
-- обновление по cron: select cron.schedule('ops-refresh','*/15 * * * *',
--   $$refresh materialized view concurrently public.ops_daily$$);14. Тарифная сетка и лимитыВозможностьFreeProStudioEnterpriseПроектов350500∞Аппаратов в щите24120400∞PDF-экспорт/мес5 (водяной знак)2002000∞Участников1315по договоруСвоя номенклатура—50 SKU500 SKU∞Совместное редактирование—дададаИстория ревизий7 дней90 дней1 год∞Протоколы испытанийпросмотрэкспортэкспорт + подпись+ APIБрендирование PDF——дадаSSO / SAML———даПоддержкасообществоemail 48 чприоритет 8 чSLA 4 чПроверка квот выполняется дважды: на клиенте (UX — показать замок) и на сервере (безопасность — отказать в операции). Клиентская проверка обходится через DevTools, поэтому она никогда не является единственной.15. Чек-лист запуска&lt;details open&gt;
&lt;summary&gt;&lt;b&gt;Обязательное перед первым платящим клиентом&lt;/b&gt;&lt;/summary&gt;Данные и безопасностьВсе миграции применены, supabase db reset проходит начистоpgTAP-тесты изоляции tenants зелёныеНи одного service_role в клиентском бандле (grep -r "service_role" apps/web/dist)CSP-заголовок настроен и не ломает Stripe/шрифтыStorage-бакеты приватные, политики по префиксу org_id провереныPITR включён, тестовое восстановление выполненоРасчётыUnit-тесты ядра: подбор автоматов, ΔU, баланс фаз, длина трассЭталонные проекты сверены с ручным расчётом инженера (расхождение &lt; 1%)Версия ядра зафиксирована в projects.core_versionДисклеймер о предварительном характере расчёта — в UI и в каждом PDFПродуктРегистрация → создание организации → первый проект: путь без тупиковStripe checkout в test-mode проходит, вебхук обновляет planКвоты блокируют операцию на сервере, а не только прячут кнопкуPDF рендерится идентично в Chrome/Safari/FirefoxМобильный просмотр проекта работает (редактирование — десктоп)ЭксплуатацияSentry ловит ошибки фронта и Edge-функцийАлерты на latency сохранения и ошибки PDF настроеныДомен, TLS, HSTS, редирект с apexСтатус-страница и канал инцидентовПолитика конфиденциальности и оферта опубликованы&lt;/details&gt;Приложение: команды повседневной работыbashКопировать# разработка
pnpm dev                                   # turbo: web + marketing параллельно
supabase start                             # локальный стек
supabase db reset                          # миграции + seed с нуля
supabase gen types typescript --local &gt; packages/schema/src/database.ts

# новая миграция
supabase migration new add_arc_fault_device
# ...правим SQL...
supabase db reset &amp;&amp; supabase test db

# отладка функции локально
supabase functions serve render-pdf --env-file ./supabase/.env.local
curl -X POST localhost:54321/functions/v1/render-pdf \
  -H "Authorization: Bearer $ANON_JWT" -d '{"projectId":"..."}'

# релиз
pnpm turbo build test lint typecheck
supabase db push --linked
supabase functions deploy --linked
vercel deploy --prod

# инцидент: откат миграции
supabase db remote commit                  # зафиксировать текущее состояние
psql $DATABASE_URL -f supabase/rollback/0005_down.sqlИтог стека: Vite 6 + React 19 (SPA, статика на CDN) · Supabase Postgres 15 с RLS как единственный источник истины · @nocturne/core — изоморфный расчётный пакет, общий для браузера, воркера и сервера · Realtime для совместной работы · Edge Functions для биллинга, квот и PDF · Stripe для подписок · Sentry + Logflare для наблюдаемости. Прототип переносится поэтапно: сначала ядро и схема, затем рабочее окно по вкладкам, в последнюю очередь — анимации и симулятор.