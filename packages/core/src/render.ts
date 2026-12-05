import type { ModelDerived } from './model'

export interface RenderOptions {
  width?: number
  theme?: 'dark' | 'light'
}

/** Однолинейная схема как SVG-строка — работает в браузере, воркере и Deno */
export function renderSingleLineSVG(model: ModelDerived, opts: RenderOptions = {}): string {
  const width = opts.width ?? 720
  const rowH = 34
  const height = Math.max(120, model.circuits.length * rowH + 64)
  const dark = opts.theme !== 'light'
  const accent = dark ? '#FFA05C' : '#FF6B2C'
  const ink = dark ? '#EDF0F3' : '#121417'
  const line = dark ? '#2C3238' : '#D9DEE3'
  const bg = dark ? '#171A1E' : '#FFFFFF'

  const rows = model.circuits
    .map((c, i) => {
      const y = 44 + i * rowH
      return (
        `<g><text x="14" y="${y + 5}" fill="${ink}" font-family="Space Grotesk" font-size="11">${escapeXml(c.name)}</text>` +
        `<text x="${width - 14}" y="${y + 5}" text-anchor="end" fill="${accent}" font-family="Space Grotesk" font-size="11">${c.breaker} А · ${c.cable} мм² · ${c.curve}</text>` +
        `<line x1="14" y1="${y + 12}" x2="${width - 14}" y2="${y + 12}" stroke="${line}" stroke-width="1"/></g>`
      )
    })
    .join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Однолинейная схема">` +
    `<rect width="${width}" height="${height}" rx="12" fill="${bg}"/>` +
    `<text x="14" y="24" fill="${ink}" font-family="Space Grotesk" font-size="13" font-weight="600">Однолинейка · ${model.circuits.length} групп</text>` +
    rows +
    `</svg>`
  )
}

function escapeXml(value: string): string {
  const map: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }
  return value.replace(/[<>&"']/g, (ch) => map[ch] ?? ch)
}
