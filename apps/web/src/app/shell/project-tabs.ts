export interface ProjectTab {
  id: string
  label: string
  num: number
}

export const PROJECT_TABS: readonly ProjectTab[] = [
  { id: 'object', label: 'Объект', num: 1 },
  { id: 'circuits', label: 'Группы', num: 2 },
  { id: 'panel', label: 'Щит CAD', num: 3 },
  { id: 'sim', label: 'Симулятор', num: 4 },
  { id: 'scheme', label: 'Схема', num: 5 },
  { id: 'cables', label: 'Кабели', num: 6 },
  { id: 'catalog', label: 'Номенклатура', num: 7 },
  { id: 'report', label: 'Отчёт', num: 8 },
]
