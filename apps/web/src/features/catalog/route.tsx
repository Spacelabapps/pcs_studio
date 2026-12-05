import { BRANDS } from '@nocturne/core'
import { Hint, Panel, Tag } from '@nocturne/ui'

export function Component() {
  return (
    <Panel title="Номенклатура" subtitle="бренды · прайсы">
      <Hint>
        Глобальный каталог и свои артикулы появятся после таблиц <code>brands</code> / <code>catalog_skus</code>.
        Ниже — профили брендов из <code>@nocturne/core/catalog</code>, по которым работает «умная замена».
      </Hint>
      <div className="grid3" style={{ marginTop: 16 }}>
        {BRANDS.map((brand) => (
          <div key={brand.code} className="insp" style={{ marginTop: 0 }}>
            <h4>
              {brand.name} <Tag>{brand.code}</Tag>
            </h4>
            <dl>
              <dt>Множитель цены</dt>
              <dd className="mono">×{brand.priceMult}</dd>
              <dt>Отключающая способность</dt>
              <dd className="mono">{brand.breakingKa} кА</dd>
              <dt>Индекс качества</dt>
              <dd className="mono">{brand.qualityIndex}</dd>
              <dt>Срок поставки</dt>
              <dd className="mono">{brand.leadDays} дн.</dd>
              <dt>Страна</dt>
              <dd>{brand.country}</dd>
            </dl>
          </div>
        ))}
      </div>
    </Panel>
  )
}
