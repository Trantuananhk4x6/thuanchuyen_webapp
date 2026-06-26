import { z } from "zod";

export const RejectKycSchema = z.object({
  reason: z.string().min(10).max(500),
});

export const BlockUserSchema = z.object({
  reason: z.string().min(10).max(500),
});

export const UpdatePricingSchema = z.object({
  baseFare: z.number().int().min(0).optional(),
  commissionPct: z.number().min(0).max(1).optional(),
  costShareCapPct: z.number().min(0).max(1).optional(),
  holdDays: z.number().int().min(0).max(60).optional(),
  cargoPricing: z.record(z.unknown()).optional(),
  surgeRules: z.record(z.unknown()).optional(),
  perKmTiers: z.array(z.object({ upToKm: z.number(), pricePerKm: z.number().int() })).optional(),
});

export const CreateAreaPricingSchema = z.object({
  originProvince: z.string().min(2).max(100),
  destProvince: z.string().min(2).max(100),
  pricePerSeat: z.number().int().min(0).optional(),
  priceBand: z
    .object({ min: z.number().int().min(0), max: z.number().int().min(0) })
    .optional(),
  active: z.boolean().default(true),
});

export const UpdateAreaPricingSchema = z.object({
  pricePerSeat: z.number().int().min(0).optional(),
  priceBand: z
    .object({ min: z.number().int().min(0), max: z.number().int().min(0) })
    .optional(),
  active: z.boolean().optional(),
});

export const ApproveWithdrawalSchema = z.object({
  note: z.string().max(500).optional(),
});

export const RejectWithdrawalSchema = z.object({
  note: z.string().min(5).max(500),
});

export const ManualRefundSchema = z.object({
  amount: z.number().int().min(1),
  reason: z.string().min(5).max(500),
});

export const HandleReportSchema = z.object({
  status: z.enum(["INVESTIGATING", "RESOLVED", "DISMISSED"]),
  adminNote: z.string().max(1000).optional(),
});

export const UpdateCargoConfigSchema = z.object({
  enabled: z.boolean().optional(),
  maxWeightKg: z.number().min(0).max(100000).optional(),
  pricePerKg: z.number().int().min(0).optional(),
});

export const StatsExportSchema = z.object({
  type: z.enum(["trips", "earnings", "users", "withdrawals"]),
  from: z.string().datetime(),
  to: z.string().datetime(),
});

export const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
