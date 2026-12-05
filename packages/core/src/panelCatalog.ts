import type { DeviceKind, StickerIconId, StickerTemplate, WireNet } from './model'

/** Цвета жил — совпадают с дизайн-токенами NOCTURNE (--wL1 … --wPE) */
export const WIRE_NET_META: Record<WireNet, { color: string; name: string }> = {
  L1: { color: '#A46B38', name: 'L1 коричневый' },
  L2: { color: '#2B3036', name: 'L2 чёрный' },
  L3: { color: '#949CA6', name: 'L3 серый' },
  N: { color: '#3B82F6', name: 'N синий' },
  PE: { color: '#9ACD32', name: 'PE жёлто-зелёный' },
  BUS: { color: '#FF6B2C', name: 'Шина-гребёнка' },
  CTRL: { color: '#D98CFF', name: 'Цепь управления' },
}

export const DEVICE_KIND_META: Record<DeviceKind, { color: string; name: string; short: string }> = {
  main: { color: '#FF6B2C', name: 'Вводной АВ', short: 'Ввод' },
  mcb: { color: '#6FA8FF', name: 'Автомат группы', short: 'АВ' },
  rcd: { color: '#4FBF8B', name: 'УЗО', short: 'УЗО' },
  rcbo: { color: '#B98CFF', name: 'Дифавтомат АВДТ', short: 'АВДТ' },
  spd: { color: '#FFB020', name: 'УЗИП', short: 'УЗИП' },
  relay: { color: '#48D1CC', name: 'Реле напряжения', short: 'РН' },
  meter: { color: '#C9CDD3', name: 'Счётчик', short: 'Счётч.' },
  lamp: { color: '#FF758F', name: 'Индикация фаз', short: 'Лампы' },
  blank: { color: '#545D68', name: 'Заглушка', short: 'Загл.' },
  switch: { color: '#6DD5A8', name: 'Выключатель нагрузки', short: 'ВН' },
  contactor: { color: '#F4A261', name: 'Контактор', short: 'КМ' },
  timer: { color: '#8EA8FF', name: 'Таймер / астро-реле', short: 'Таймер' },
  terminal: { color: '#7C858F', name: 'Клемма', short: 'Клемма' },
  other: { color: '#7C858F', name: 'Прочее', short: 'Проч.' },
}

export interface PanelPaletteItem {
  key: string
  kind: DeviceKind
  name: string
  modules: number
  price: number
  rating: string
  amps: number
  poles: string
  diffMa?: number
}

/** Палитра модулей DIN 35 для редактора щита */
export const PANEL_PALETTE: readonly PanelPaletteItem[] = [
  { key: 'relay', kind: 'relay', name: 'Реле напряжения', modules: 2, price: 5400, rating: '63 А', amps: 63, poles: '2P' },
  { key: 'spd', kind: 'spd', name: 'УЗИП класс II', modules: 4, price: 9800, rating: '40 кА', amps: 40, poles: '4P' },
  { key: 'meter', kind: 'meter', name: 'Счётчик 3ф DIN', modules: 4, price: 6900, rating: '5(80) А', amps: 80, poles: '4P' },
  { key: 'lamp', kind: 'lamp', name: 'Индикатор фаз L1-L3', modules: 1, price: 1200, rating: '3×LED', amps: 1, poles: '3P' },
  { key: 'switch', kind: 'switch', name: 'Выключатель нагрузки', modules: 2, price: 2400, rating: '63 А', amps: 63, poles: '2P' },
  { key: 'contactor', kind: 'contactor', name: 'Контактор модульный', modules: 2, price: 3200, rating: '25 А', amps: 25, poles: '2P' },
  { key: 'timer', kind: 'timer', name: 'Астро-таймер', modules: 2, price: 4800, rating: '16 А', amps: 16, poles: '1P' },
  { key: 'rcd', kind: 'rcd', name: 'УЗО 30 мА', modules: 2, price: 4300, rating: '40 А / 30мА', amps: 40, poles: '2P', diffMa: 30 },
  { key: 'rcbo', kind: 'rcbo', name: 'Дифавтомат АВДТ', modules: 2, price: 4900, rating: 'C16 / 30мА', amps: 16, poles: '2P', diffMa: 30 },
  { key: 'mcb', kind: 'mcb', name: 'Автомат C16', modules: 1, price: 900, rating: 'C16', amps: 16, poles: '1P' },
  { key: 'blank', kind: 'blank', name: 'Заглушка DIN', modules: 1, price: 120, rating: 'резерв', amps: 0, poles: '1M' },
]

/** Цена кабеля ВВГнг(А)-LS, ₽/м по сечению */
export const CABLE_PRICE_PER_M: Record<number, number> = {
  1.5: 38,
  2.5: 58,
  4: 88,
  6: 126,
  10: 210,
  16: 330,
  25: 520,
  35: 720,
  50: 980,
  70: 1380,
  95: 1850,
}

export const PANEL_ENCLOSURE_SIZES = [12, 24, 36, 48, 54, 72, 96, 120] as const


export const STICKER_ICON_OPTIONS: readonly { id: StickerIconId; label: string }[] = [
  { id: 'lamp', label: 'Свет' },
  { id: 'plug', label: 'Розетки' },
  { id: 'kitchen', label: 'Плита' },
  { id: 'flame', label: 'Котёл' },
  { id: 'snowflake', label: 'Климат' },
  { id: 'droplets', label: 'Вода/СУ' },
  { id: 'car', label: 'EV/Гараж' },
  { id: 'wifi', label: 'Сеть' },
  { id: 'gate', label: 'Ворота' },
  { id: 'fan', label: 'Вент.' },
  { id: 'cpu', label: 'Авт.' },
  { id: 'zap', label: 'Ток' },
  { id: 'shield', label: 'Охрана' },
  { id: 'earth', label: 'PE' },
  { id: 'lock', label: 'Замок' },
  { id: 'award', label: 'Знак' },
]

export const STICKER_TEMPLATES: readonly StickerTemplate[] = [
  { id: 'stk-brand-abb', category: 'brand', title: 'ABB', subtitle: 'System pro M', icon: 'award', color: '#EF4444', bg: '#1D1214', brandKey: 'abb', shape: 'badge' },
  { id: 'stk-brand-sch', category: 'brand', title: 'Schneider', subtitle: 'Acti9 Series', icon: 'award', color: '#22C55E', bg: '#101D14', brandKey: 'se', shape: 'badge' },
  { id: 'stk-brand-lg', category: 'brand', title: 'Legrand', subtitle: 'RX3 / DX3', icon: 'award', color: '#F97316', bg: '#1E1510', brandKey: 'legrand', shape: 'badge' },
  { id: 'stk-brand-hager', category: 'brand', title: 'Hager', subtitle: 'volta / MBN', icon: 'award', color: '#38BDF8', bg: '#101A22', brandKey: 'hager', shape: 'badge' },
  { id: 'stk-brand-se', category: 'brand', title: 'Systeme Electric', subtitle: 'CITY9 / ЩР', icon: 'award', color: '#22C55E', bg: '#101C16', brandKey: 'se', shape: 'badge' },
  { id: 'stk-brand-iek', category: 'brand', title: 'IEK', subtitle: 'KARAT PRO', icon: 'award', color: '#FACC15', bg: '#1D1A0E', brandKey: 'iek', shape: 'badge' },
  { id: 'stk-brand-dekraft', category: 'brand', title: 'DEKraft', subtitle: 'AVERES', icon: 'award', color: '#FB7185', bg: '#1E1216', brandKey: 'dekraft', shape: 'badge' },

  { id: 'stk-cons-light', category: 'consumer', title: 'Освещение', subtitle: 'LED / Люстры', icon: 'lamp', color: '#FFA05C', bg: '#1E1813', shape: 'plaque' },
  { id: 'stk-cons-socket', category: 'consumer', title: 'Розетки', subtitle: '230 В · 16А', icon: 'plug', color: '#6FA8FF', bg: '#131A24', shape: 'plaque' },
  { id: 'stk-cons-kitchen', category: 'consumer', title: 'Варочная', subtitle: 'Плита / Духовка', icon: 'kitchen', color: '#FF6B2C', bg: '#211512', shape: 'plaque' },
  { id: 'stk-cons-bath', category: 'consumer', title: 'Санузел', subtitle: 'УЗО 30мА', icon: 'droplets', color: '#38BDF8', bg: '#111C24', shape: 'plaque' },
  { id: 'stk-cons-heat', category: 'consumer', title: 'Котёл', subtitle: 'Отопление', icon: 'flame', color: '#FF5A46', bg: '#221414', shape: 'plaque' },
  { id: 'stk-cons-clima', category: 'consumer', title: 'Климат', subtitle: 'Кондиционер', icon: 'snowflake', color: '#48D1CC', bg: '#111E20', shape: 'plaque' },
  { id: 'stk-cons-ev', category: 'consumer', title: 'Зарядка EV', subtitle: '3ф · 7–22 кВт', icon: 'car', color: '#4FBF8B', bg: '#111E17', shape: 'plaque' },
  { id: 'stk-cons-gate', category: 'consumer', title: 'Ворота / Улица', subtitle: 'Привод / Фасад', icon: 'gate', color: '#A3E635', bg: '#171E11', shape: 'plaque' },

  { id: 'stk-spec-hv', category: 'special', title: '400 / 230 V', subtitle: 'ОПАСНО', icon: 'zap', color: '#FACC15', bg: '#231F0B', shape: 'hazard' },
  { id: 'stk-spec-pe', category: 'special', title: 'ЗАЗЕМЛЕНО', subtitle: 'Шина PE', icon: 'earth', color: '#A3E635', bg: '#162010', shape: 'round' },
  { id: 'stk-spec-loto', category: 'special', title: 'НЕ ВКЛЮЧАТЬ!', subtitle: 'Работают люди', icon: 'lock', color: '#FF5A46', bg: '#261212', shape: 'plaque' },
  { id: 'stk-spec-main', category: 'special', title: 'ГЛАВНЫЙ ВВОД', subtitle: 'Отключить при ЧС', icon: 'shield', color: '#FF6B2C', bg: '#231510', shape: 'plaque' },
  { id: 'stk-spec-otk', category: 'special', title: 'ПРОВЕРЕНО', subtitle: 'ОТК · ГОДЕН', icon: 'award', color: '#4FBF8B', bg: '#102018', shape: 'round' },
]

const CATEGORY_LABEL: Record<string, string> = {
  light: 'освещение',
  socket: 'розетки',
  wet: 'влажная зона',
  ev: 'зарядка EV',
  motor: 'двигатель',
  hvac: 'климат',
  other: 'прочее',
}

export const labelCategory = (category: string): string => CATEGORY_LABEL[category] ?? category
