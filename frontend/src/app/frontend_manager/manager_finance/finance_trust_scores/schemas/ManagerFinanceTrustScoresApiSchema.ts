import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { z } from 'zod';

const RawTrustScoreRowSchema = z.object({
  rank: z.coerce.number().optional(),
  studentName: z.string().optional().default(''),
  smartId: z.string().optional().default(''),
  shift: z.string().optional().default('Full Day'),
  trustScore: z.coerce.number().optional().default(0),
  totalPromises: z.coerce.number().optional().default(0),
  timesChanged: z.coerce.number().optional().default(0),
  fulfilledCount: z.coerce.number().optional().default(0),
  badge: z.string().optional().default('Standard'),
}).passthrough();

function normalizeRow(row: z.infer<typeof RawTrustScoreRowSchema>, index: number): TrustScoreStudentRecord {
  return {
    rank: row.rank ?? index + 1,
    studentName: row.studentName,
    smartId: row.smartId,
    shift: row.shift ?? 'Full Day',
    trustScore: row.trustScore,
    totalPromises: row.totalPromises,
    timesChanged: row.timesChanged,
    fulfilledCount: row.fulfilledCount,
    badge: row.badge,
  };
}

export const ManagerFinanceTrustScoreItemSchema = RawTrustScoreRowSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinanceTrustScoresListSchema = z
  .union([
    z.array(RawTrustScoreRowSchema),
    z.object({ items: z.array(RawTrustScoreRowSchema) }).passthrough(),
  ])
  .transform((payload): TrustScoreStudentRecord[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeRow(row, index));
  });

export const ManagerFinanceTrustScoresExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinanceTrustScoresExportCsvResult = z.infer<typeof ManagerFinanceTrustScoresExportCsvSchema>;
