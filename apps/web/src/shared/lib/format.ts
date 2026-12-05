const decimal = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })

export const formatNumber = (value: number): string => decimal.format(value)
export const formatKw = (value: number): string => `${decimal.format(value)} кВт`
export const formatArea = (value: number): string => `${decimal.format(value)} м²`
export const formatMeters = (value: number): string => `${decimal.format(value)} м`
export const formatMoney = (value: number): string => money.format(value)
export const formatPercent = (value: number): string => `${decimal.format(value)}%`
