import type { ModelDerived } from '@nocturne/core'

export interface PdfWorkerRequest {
  model: ModelDerived
  projectName: string
  watermark: boolean
}

export interface PdfWorkerResponse {
  html: string
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PdfWorkerRequest>) => void) | null
  postMessage: (message: PdfWorkerResponse) => void
}

/**
 * Печатный комплект на клиенте. Серверный render-pdf использует тот же
 * @nocturne/core/renderPrintSheet, чтобы PDF совпадал с предпросмотром.
 */
scope.onmessage = (event) => {
  const { model, projectName, watermark } = event.data
  const rows = model.circuits
    .map((c) => `<tr><td>${c.name}</td><td>${c.breaker} А</td><td>${c.cable} мм²</td><td>${c.drop}%</td></tr>`)
    .join('')

  scope.postMessage({
    html: `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${projectName}</title></head>
<body><h1>${projectName}</h1>${watermark ? '<p>NOCTURNE · предварительный расчёт</p>' : ''}
<table><thead><tr><th>Группа</th><th>Автомат</th><th>Кабель</th><th>ΔU</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`,
  })
}
