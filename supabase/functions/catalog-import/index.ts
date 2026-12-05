/**
 * Импорт прайсов поставщиков в catalog_skus.
 * TODO после миграций: парсинг CSV/XLSX и upsert с org_id (NULL = глобальный каталог).
 */
Deno.serve(async () => Response.json({ error: 'catalog-import пока не реализован' }, { status: 501 }))
