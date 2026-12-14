import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { z } from 'zod';

const RawGapRowSchema = z.object({
  seatNo: z.string().optional(),
  seatCode: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  timing: z.string().optional(),
  floor: z.string().optional().default('Main Hall'),
  lastOccupied: z.string().optional().default(''),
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
  name: z.string().optional().default('Lead'),
  phone: z.string().optional().default(''),
  preferredShift: z.string().optional().default('Morning'),
  preferredFloor: z.string().optional().default('Any Floor'),
  budget: z.string().optional().default('—'),
  intent: z.string().optional(),
  status: z.string().optional().default('New'),
  enquiryDate: z.string().optional(),
  createdAt: z.string().optional(),
}).passthrough();

function normalizeGapRow(row: z.infer<typeof RawGapRowSchema>): GapRow {
  const shiftLabel = row.shift ?? row.shiftName ?? 'Morning';
  const fallbackSeatNo = row.timing ? `${shiftLabel} (${row.timing})` : shiftLabel;
  const fallbackOccupied =
    row.totalCapacity != null
      ? `${row.occupiedSeats ?? 0}/${row.totalCapacity} (${row.occupancyPct ?? 0}%)`
      : '';
  return {
    seatNo: row.seatNo ?? row.seatCode ?? fallbackSeatNo,
    shift: shiftLabel,
    floor: row.floor,
    lastOccupied: row.lastOccupied || fallbackOccupied,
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
      name: row.name,
      phone: row.phone,
      preferredShift: row.preferredShift,
      preferredFloor: row.preferredFloor,
      budget: row.budget,
      intent: normalizeIntent(row.intent, row.status),
      inquiryDate: String(row.enquiryDate ?? row.createdAt ?? '').slice(0, 10),
    }));
  });

export const ManagerSeatGapExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerSeatGapExportCsvResult = z.infer<typeof ManagerSeatGapExportCsvSchema>;
