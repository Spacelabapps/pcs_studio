-- Локальный seed: бренды и глобальные артикулы каталога.
-- Идемпотентно, совпадает с миграцией 0005_catalog.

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
