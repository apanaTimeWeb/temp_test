import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { z } from 'zod';

const RawTrustScoreRowSchema = z.object({
  id: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
  memberId: z.string().nullable().optional(),
  rank: z.coerce.number().optional(),
  studentName: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  shift: z.string().nullable().optional(),
  trustScore: z.coerce.number().nullable().optional(),
  totalPromises: z.coerce.number().nullable().optional(),
  timesChanged: z.coerce.number().nullable().optional(),
  fulfilledCount: z.coerce.number().nullable().optional(),
  badge: z.string().nullable().optional(),
}).strict();

function normalizeBadge(rawBadge: string | null | undefined): string {
  const lowered = (rawBadge ?? '').trim().toLowerCase();
  if (lowered === 'reliable' || lowered === 'moderate' || lowered === 'low') {
    return lowered;
  }
  return 'moderate';
}

function normalizeRow(row: z.infer<typeof RawTrustScoreRowSchema>, index: number): TrustScoreStudentRecord {
  const trustScore = Number(row.trustScore ?? 0);
  return {
    rank: row.rank ?? index + 1,
    studentName: row.studentName?.trim() || 'Student',
    smartId: row.smartId?.trim() || '',
    shift: row.shift?.trim() || 'Full Day',
    trustScore,
    totalPromises: Number(row.totalPromises ?? 0),
    timesChanged: Number(row.timesChanged ?? 0),
    fulfilledCount: Number(row.fulfilledCount ?? 0),
    badge: normalizeBadge(row.badge),
  };
}

export const ManagerFinanceTrustScoreItemSchema = RawTrustScoreRowSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinanceTrustScoresListSchema = z
  .union([
    z.array(RawTrustScoreRowSchema),
    z.object({ items: z.array(RawTrustScoreRowSchema) }).strict(),
  ])
  .transform((payload): TrustScoreStudentRecord[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeRow(row, index));
  });

export const ManagerFinanceTrustScoresExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export type ManagerFinanceTrustScoresExportCsvResult = z.infer<typeof ManagerFinanceTrustScoresExportCsvSchema>;
