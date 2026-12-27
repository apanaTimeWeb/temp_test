// RESPONSIBILITY: Zod boundary validation schemas for manager accounts_seat_gap_report API responses.
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { z } from 'zod';

const RawGapRowSchema = z.object({
  id: z.string().optional(),
  seatId: z.string().optional(),
  shiftId: z.string().nullable().optional(),
  branchId: z.string().optional(),
  seatNo: z.string().optional(),
  seatCode: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().nullable().optional(),
  timing: z.string().nullable().optional(),
  floor: z.string().nullable().optional(),
  floorLabel: z.string().nullable().optional(),
  lastOccupied: z.string().nullable().optional(),
  lastOccupiedDate: z.string().nullable().optional(),
  gapDays: z.coerce.number().optional(),
  vacantSeats: z.coerce.number().optional(),
  occupiedSeats: z.coerce.number().optional(),
  totalCapacity: z.coerce.number().optional(),
  occupancyPct: z.coerce.number().optional(),
  overbookedCount: z.coerce.number().optional(),
  unassignedBranchSeats: z.coerce.number().optional(),
  currency: z.string().optional(),
  monthlyRateMinor: z.coerce.number().optional(),
  actualRevenueMinor: z.coerce.number().optional(),
  revenueLoss: z.coerce.number().optional(),
  revenueLossMinor: z.coerce.number().optional(),
  revenueGapMinor: z.coerce.number().optional(),
  potentialRevenueMinor: z.coerce.number().optional(),
  status: z.string().optional().default('vacant'),
}).strict();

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
}).strict();

function normalizeGapRow(row: z.infer<typeof RawGapRowSchema>): GapRow {
  const shiftLabel = row.shift?.trim() || row.shiftName?.trim() || '';
  const fallbackSeatNo = row.timing ? `${shiftLabel} (${row.timing})`.trim() : shiftLabel;
  const capacity = row.totalCapacity;
  const occupied = row.occupiedSeats;
  const overbooked =
    row.overbookedCount !== undefined
      ? row.overbookedCount
      : capacity !== undefined && occupied !== undefined
        ? Math.max(0, occupied - capacity)
        : undefined;
  const rawPct =
    row.occupancyPct !== undefined
      ? row.occupancyPct
      : capacity !== undefined && capacity > 0 && occupied !== undefined
        ? Math.round((occupied / capacity) * 100)
        : undefined;
  return {
    ...(row.id || row.seatId || row.shiftId ? { id: row.id ?? row.seatId ?? row.shiftId ?? undefined } : {}),
    seatNo: row.seatNo?.trim() || row.seatCode?.trim() || fallbackSeatNo,
    shift: shiftLabel,
    floor: (row.floor ?? row.floorLabel)?.trim() ?? '',
    lastOccupied: (row.lastOccupied ?? row.lastOccupiedDate)?.trim() ?? '',
    gapDays: row.gapDays ?? 0,
    ...(row.vacantSeats !== undefined ? { vacantSeats: row.vacantSeats } : {}),
    ...(occupied !== undefined ? { occupiedSeats: occupied } : {}),
    ...(capacity !== undefined ? { totalCapacity: capacity } : {}),
    ...(rawPct !== undefined ? { occupancyPct: rawPct } : {}),
    ...(overbooked !== undefined ? { overbookedCount: overbooked } : {}),
    ...(row.unassignedBranchSeats !== undefined ? { unassignedBranchSeats: row.unassignedBranchSeats } : {}),
    ...(row.currency ? { currency: row.currency } : {}),
    revenueLoss: row.revenueLoss ?? row.revenueLossMinor ?? row.revenueGapMinor ?? row.potentialRevenueMinor ?? 0,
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
    z.object({ rows: z.array(RawGapRowSchema) }).strict(),
    z.object({ items: z.array(RawGapRowSchema) }).strict(),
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
    z.object({ items: z.array(RawLeadSchema) }).strict(),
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
  totalMatching: z.coerce.number().optional(),
  truncated: z.boolean().optional(),
}).strict();

export type ManagerSeatGapExportCsvResult = z.infer<typeof ManagerSeatGapExportCsvSchema>;

export const ManagerSeatGapStatusUpdateSchema = z.object({
  id: z.string().optional(),
  status: z.enum(['vacant', 'maintenance']).optional(),
}).strict();

export type ManagerSeatGapStatusUpdateResult = z.infer<typeof ManagerSeatGapStatusUpdateSchema>;
