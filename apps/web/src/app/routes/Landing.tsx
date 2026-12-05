import { buildModel, createDemoModel } from '@nocturne/core'
import { Button, Kpi, KpiRow, Logo, Panel, Tag } from '@nocturne/ui'
import { Link } from 'react-router-dom'
import { formatArea, formatKw, formatMeters } from '@/shared/lib/format'

const demo = createDemoModel('landing')
const derived = buildModel(demo)

export function Landing() {
  return (
    <>
      <div className="amb" aria-hidden="true" />
      <div className="bp" aria-hidden="true" />
      <header className="hd">
        <div className="wrap">
          <Logo />
          <nav className="nav" aria-label="Навигация лендинга">
            <Link to="/app" className="tab on">
              Студия
            </Link>
            <Link to="/login" className="tab">
              Вход
            </Link>
          </nav>
          <div className="hact">
            <Tag tone="or">v3 · SaaS</Tag>
          </div>
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <div className="hgrid">
            <div>
              <span className="eyeb">Модуль студии · Щитовой CAD v3</span>
              <h1 className="dsp" style={{ margin: '14px 0' }}>
                Объект, щит и <span className="or">проводники</span>
              </h1>
              <p className="lead">
                Этажи, помещения и потребители дают модель нагрузок. Группы, аппараты и кабель считаются автоматически,
                монтаж на DIN-рейках виден до последнего НШВИ, защиты проверяются симулятором.
              </p>
              <div className="acts" style={{ marginTop: 20 }}>
                <Link to="/app">
                  <Button>Открыть студию</Button>
                </Link>
                <Link to="/login">
                  <Button variant="ghost">Войти</Button>
                </Link>
              </div>
            </div>
            <KpiRow>
              <Kpi label="Площадь объекта" value={formatArea(derived.areaM2)} hint={`${derived.rooms} помещений`} />
              <Kpi label="Установленная мощность" value={formatKw(derived.installedKw)} hint={`${derived.consumers} потребителей`} />
              <Kpi label="Расчётная (с Ku)" value={formatKw(derived.calculatedKw)} hint={`Ku ${demo.params.demandFactor}`} />
              <Kpi label="Кабель по трассам" value={formatMeters(derived.cableLengthM)} hint={`${derived.circuits.length} групп`} />
            </KpiRow>
          </div>
        </section>

        <div className="hazard" />

        <section className="pad">
          <Panel title="Что внутри каркаса" subtitle="структура по implement_plan.txt">
            <div className="grid3">
              <div>
                <Tag tone="info">@nocturne/core</Tag>
                <p className="sm" style={{ marginTop: 8 }}>
                  Чистое расчётное ядро: подбор автоматов, ΔU, баланс фаз, симулятор, SVG-однолинейка. Общее для
                  браузера, воркера и Edge Functions.
                </p>
              </div>
              <div>
                <Tag tone="info">@nocturne/ui</Tag>
                <p className="sm" style={{ marginTop: 8 }}>
                  Дизайн-токены и компоненты студии: палитра из ui_template.html, панели, KPI, теги, подсказки,
                  тема шапки и меню.
                </p>
              </div>
              <div>
                <Tag tone="info">@nocturne/schema</Tag>
                <p className="sm" style={{ marginTop: 8 }}>
                  Zod-схемы ввода и типы БД для supabase-js. Миграции подключаются отдельным этапом.
                </p>
              </div>
            </div>
          </Panel>
        </section>
      </main>
    </>
  )
}
