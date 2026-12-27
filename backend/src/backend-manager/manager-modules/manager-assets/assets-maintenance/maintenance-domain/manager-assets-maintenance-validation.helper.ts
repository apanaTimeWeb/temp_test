// RESPONSIBILITY: Pure validation, PG error extraction, and CSV payload builder keeping maintenance service <= 300L (Rule 75).
// FLOW: ManagerAssetsMaintenanceService -> manager-assets-maintenance-validation.helper.ts

import { ManagerAssetsMaintenanceValidationException } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance.mapper.js';

import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type { ManagerAssetMaintenanceExportResult } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

export function extractMaintPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export function assertMaintUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerAssetsMaintenanceValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertMaintValidDate(raw: string | undefined, field: string): string | null {
  if (!raw?.trim()) return null;
  const match = DATE_PREFIX_RE.exec(raw.trim());
  if (!match) {
    throw new ManagerAssetsMaintenanceValidationException(`Valid ${field} date is required`);
  }
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerAssetsMaintenanceValidationException(`Invalid calendar date for ${field}`);
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function buildMaintenanceCsvExport(
  rows: ManagerAssetMaintenanceDomain[],
  totalMatching: number,
  maxRows: number,
  businessDate: string,
): ManagerAssetMaintenanceExportResult {
  const bounded = rows.slice(0, maxRows);
  const header = ['Asset Code', 'Asset Name', 'Issue', 'Reported Date', 'Scheduled Date', 'Completed Date', 'Vendor', 'Currency', 'Cost', 'Status'].join(',');
  const lines = bounded.map((r) =>
    [
      escapeCsvCell(r.assetCode),
      escapeCsvCell(r.assetName),
      escapeCsvCell(r.issue),
      escapeCsvCell(r.reportedDate),
      escapeCsvCell(r.scheduledDate ?? ''),
      escapeCsvCell(r.completedDate ?? ''),
      escapeCsvCell(r.vendorName ?? ''),
      escapeCsvCell(r.currency),
      formatMinorToMajorCsv(r.costMinor, r.currency),
      escapeCsvCell(r.status),
    ].join(','),
  );
  return {
    filename: `manager-asset-maintenance-${businessDate}.csv`,
    csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
    count: bounded.length,
    totalMatching,
    truncated: totalMatching > bounded.length,
  };
}
