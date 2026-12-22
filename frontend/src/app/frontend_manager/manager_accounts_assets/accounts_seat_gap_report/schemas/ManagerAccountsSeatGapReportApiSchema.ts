// RESPONSIBILITY: Zod boundary validation schemas for manager accounts_seat_gap_report API responses.
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { z } from 'zod';

const RawGapRowSchema = z.object({
  id: z.string().optional(),
  shiftId: z.string().optional(),
  seatNo: z.string().optional(),
  seatCode: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  timing: z.string().optional(),
  floor: z.string().nullable().optional(),
  lastOccupied: z.string().nullable().optional(),
  gapDays: z.coerce.number().optional(),
  vacantSeats: z.coerce.number().optional(),
  occupiedSeats: z.coerce.number().optional(),
  totalCapacity: z.coerce.number().optional(),
  occupancyPct: z.coerce.number().optional(),
  revenueLoss: z.coerce.number().optional(),
  revenueGapMinor: z.coerce.number().optional(),
  potentialRevenueMinor: z.coerce.number().optional(),
  status: z.string().optional().default('vacant'),
}).passthrough();

const RawLeadSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  preferredShift: z.string().nullable().optional(),
  preferredFloor: z.string().nullable().optional(),
  budget: z.string().nullable().optional(),
  intent: z.string().optional(),
  status: z.string().nullable().optional(),
  enquiryDate: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
}).passthrough();

function normalizeGapRow(row: z.infer<typeof RawGapRowSchema>): GapRow {
  const shiftLabel = row.shift?.trim() || row.shiftName?.trim() || '';
  const fallbackSeatNo = row.timing ? `${shiftLabel} (${row.timing})`.trim() : shiftLabel;
  const fallbackOccupied =
    row.totalCapacity != null
      ? `${row.occupiedSeats ?? 0}/${row.totalCapacity} (${row.occupancyPct ?? 0}%)`
      : '';
  return {
    ...(row.id || row.shiftId ? { id: row.id ?? row.shiftId } : {}),
    seatNo: row.seatNo?.trim() || row.seatCode?.trim() || fallbackSeatNo,
    shift: shiftLabel,
    floor: row.floor?.trim() ?? '',
    lastOccupied: row.lastOccupied?.trim() || fallbackOccupied,
    gapDays: row.gapDays ?? row.vacantSeats ?? 0,
    revenueLoss: row.revenueLoss ?? row.revenueGapMinor ?? row.potentialRevenueMinor ?? 0,
    status: row.status.trim().toLowerCase() === 'maintenance' ? 'maintenance' : 'vacant',
  };
}

function normalizeIntent(intent: string | undefined, status: string): MatchingLead['intent'] {
  if (intent === 'Hot' || intent === 'Warm' || intent === 'Trial') return intent;
  const upper = status.trim().toUpperCase();
  if (upper === 'VISITED' || upper === 'FOLLOW_UP' || upper === 'HOT') return 'Hot';
  if (upper === 'TRIAL') return 'Trial';
  return 'Warm';
}

export const ManagerSeatGapReportListSchema = z
  .union([
    z.array(RawGapRowSchema),
    z.object({ rows: z.array(RawGapRowSchema) }).passthrough(),
    z.object({ items: z.array(RawGapRowSchema) }).passthrough(),
  ])
  .transform((payload): GapRow[] => {
    const rows: Array<z.infer<typeof RawGapRowSchema>> = Array.isArray(payload)
      ? payload
      : 'rows' in payload && Array.isArray(payload.rows)
        ? payload.rows
        : 'items' in payload && Array.isArray(payload.items)
          ? payload.items
          : [];
    return rows.map(normalizeGapRow);
  });

export const ManagerSeatGapEnquiriesListSchema = z
  .union([
    z.array(RawLeadSchema),
    z.object({ items: z.array(RawLeadSchema) }).passthrough(),
  ])
  .transform((payload): MatchingLead[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => ({
      id: row.id,
      name: row.name?.trim() ?? '',
      phone: row.phone?.trim() ?? '',
      preferredShift: row.preferredShift?.trim() ?? '',
      preferredFloor: row.preferredFloor?.trim() ?? '',
      budget: row.budget?.trim() ?? '',
      intent: normalizeIntent(row.intent, row.status ?? ''),
      inquiryDate: String(row.enquiryDate ?? row.createdAt ?? '').slice(0, 10),
    }));
  });

export const ManagerSeatGapExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerSeatGapExportCsvResult = z.infer<typeof ManagerSeatGapExportCsvSchema>;

export const ManagerSeatGapStatusUpdateSchema = z.object({
  id: z.string().optional(),
  status: z.enum(['vacant', 'maintenance']).optional(),
}).passthrough();

export type ManagerSeatGapStatusUpdateResult = z.infer<typeof ManagerSeatGapStatusUpdateSchema>;
