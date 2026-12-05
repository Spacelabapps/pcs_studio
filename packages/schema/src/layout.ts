import { z } from 'zod'

export const wireNetSchema = z.enum(['L1', 'L2', 'L3', 'N', 'PE', 'BUS', 'CTRL'])
export const stickerCategorySchema = z.enum(['brand', 'consumer', 'special'])
export const stickerShapeSchema = z.enum(['badge', 'hazard', 'plaque', 'round'])
export const stickerIconSchema = z.enum([
  'lamp',
  'plug',
  'flame',
  'snowflake',
  'droplets',
  'car',
  'wifi',
  'shield',
  'zap',
  'fan',
  'lock',
  'award',
  'earth',
  'kitchen',
  'gate',
  'cpu',
])

export const panelDeviceKindSchema = z.enum([
  'main',
  'rcd',
  'rcbo',
  'mcb',
  'contactor',
  'relay',
  'meter',
  'terminal',
  'spd',
  'lamp',
  'timer',
  'switch',
  'blank',
  'other',
])

export const stickerTemplateSchema = z.object({
  id: z.string().min(1),
  category: stickerCategorySchema,
  title: z.string().min(1).max(40),
  subtitle: z.string().max(40).optional(),
  icon: stickerIconSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  bg: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  brandKey: z.string().max(16).optional(),
  shape: stickerShapeSchema.optional(),
  custom: z.boolean().optional(),
})

export const placedStickerSchema = stickerTemplateSchema.extend({
  templateId: z.string().min(1),
  x: z.number().min(0).max(4000),
  y: z.number().min(0).max(4000),
  scale: z.number().min(0.4).max(2.5).default(1),
  onCover: z.boolean().default(true),
})

export const panelCustomWireSchema = z.object({
  id: z.string().min(1),
  fromDev: z.string().min(1),
  fromPin: z.string().min(1),
  toDev: z.string().min(1),
  toPin: z.string().min(1),
  color: wireNetSchema,
  sectionMm2: z.number().positive(),
  label: z.string().max(120).optional(),
})

export const projectDeviceSchema = z.object({
  id: z.string().min(1),
  circuitId: z.string().min(1).nullable(),
  kind: panelDeviceKindSchema,
  tag: z.string().min(1).max(24),
  modules: z.number().int().min(1).max(12),
  rail: z.number().int().nonnegative(),
  slot: z.number().int().nonnegative(),
  state: z.enum(['on', 'off', 'tripped']),
  price: z.number().nonnegative(),
  name: z.string().max(120).optional(),
  rating: z.string().max(40).optional(),
  amps: z.number().nonnegative().optional(),
  poles: z.string().max(8).optional(),
  ka: z.number().nonnegative().optional(),
  diffMa: z.number().nonnegative().optional(),
  parentId: z.string().min(1).nullable().optional(),
  phase: z.enum(['L1', 'L2', 'L3', '3ф']).optional(),
  testable: z.boolean().optional(),
  article: z.string().max(60).optional(),
  info: z.string().max(160).optional(),
  custom: z.boolean().optional(),
})

export const panelConfigSchema = z.object({
  railModules: z.union([z.literal(12), z.literal(18), z.literal(24)]).default(18),
  brand: z.string().min(1).max(24).default('se'),
  reservePct: z.number().min(0).max(100).default(20),
  options: z
    .object({
      main: z.boolean().default(true),
      spd: z.boolean().default(true),
      relay: z.boolean().default(true),
      meter: z.boolean().default(true),
    })
    .default({ main: true, spd: true, relay: true, meter: true }),
  rails: z.array(z.array(z.string())).default([]),
  stickers: z.array(placedStickerSchema).default([]),
  templates: z.array(stickerTemplateSchema).default([]),
  customWires: z.array(panelCustomWireSchema).default([]),
  hiddenWires: z.array(z.string()).default([]),
})

/** Снимок компоновки щита — projects.layout */
export const projectLayoutSchema = z.object({
  version: z.literal(1).default(1),
  panel: panelConfigSchema,
  devices: z.array(projectDeviceSchema).default([]),
})

export type PanelConfigInput = z.infer<typeof panelConfigSchema>
export type ProjectLayoutInput = z.infer<typeof projectLayoutSchema>
export type PlacedStickerInput = z.infer<typeof placedStickerSchema>
export type ProjectDeviceInput = z.infer<typeof projectDeviceSchema>
