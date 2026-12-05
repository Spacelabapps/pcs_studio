import { z } from 'zod'
import { phaseCountSchema } from './project'

export const consumerCategorySchema = z.enum(['light', 'socket', 'wet', 'ev', 'motor', 'hvac', 'other'])
export const phaseLabelSchema = z.enum(['L1', 'L2', 'L3'])
export const wiringMethodSchema = z.enum(['hidden', 'conduit', 'tray'])
export const deviceKindSchema = z.enum([
  'main',
  'rcd',
  'rcbo',
  'mcb',
  'contactor',
  'relay',
  'meter',
  'terminal',
  'spd',
  'other',
])
export const deviceStateSchema = z.enum(['on', 'off', 'tripped'])

export const roomSchema = z.object({
  name: z.string().min(1).max(80),
  area: z.number().positive(),
  perimeter: z.number().positive(),
  height: z.number().positive().max(20),
  distance: z.number().nonnegative(),
  wiringMethod: wiringMethodSchema.default('hidden'),
  wetness: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(0),
  demandFactor: z.number().min(0.1).max(1).default(0.7),
})

export const consumerSchema = z.object({
  name: z.string().min(1).max(80),
  powerKw: z.number().positive(),
  qty: z.number().int().min(1).max(200).default(1),
  phases: phaseCountSchema.default(1),
  category: consumerCategorySchema.default('socket'),
  inrush: z.boolean().default(false),
})

export const circuitInputSchema = z.object({
  name: z.string().min(1).max(80),
  powerKw: z.number().positive(),
  phases: phaseCountSchema,
  phase: phaseLabelSchema,
  category: consumerCategorySchema,
  isWet: z.boolean().default(false),
  isOutdoor: z.boolean().default(false),
  hasMotor: z.boolean().default(false),
  lengthM: z.number().nonnegative().default(20),
  breakerOverride: z.number().int().positive().optional(),
  cableOverride: z.number().positive().optional(),
})

export const deviceInputSchema = z.object({
  kind: deviceKindSchema,
  tag: z.string().min(1).max(16),
  modules: z.number().int().min(1).max(12).default(1),
  rail: z.number().int().nonnegative().default(0),
  slot: z.number().int().nonnegative().default(0),
  price: z.number().nonnegative().default(0),
})

export type ConsumerCategory = z.infer<typeof consumerCategorySchema>
export type PhaseLabel = z.infer<typeof phaseLabelSchema>
export type RoomInput = z.infer<typeof roomSchema>
export type ConsumerInput = z.infer<typeof consumerSchema>
export type CircuitInput = z.infer<typeof circuitInputSchema>
export type DeviceInput = z.infer<typeof deviceInputSchema>
