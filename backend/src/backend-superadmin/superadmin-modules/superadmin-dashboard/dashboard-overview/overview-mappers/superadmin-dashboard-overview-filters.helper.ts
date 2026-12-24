// RESPONSIBILITY: Validate and normalize dashboard-overview filter query params and date ranges (Rule 75 <= 120L).
// FLOW: Controller / Service -> superadmin-dashboard-overview-filters.helper.ts -> ReadRepository

import { SuperadminDashboardOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import type { DashboardFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_TIME_RANGES = new Set(['all', 'today', '7d', '30d', 'this_month', 'custom']);
const ALLOWED_STATUSES = new Set(['all', 'active', 'suspended', 'setup', 'draft', 'inactive']);
const ALLOWED_LOGIN_ROLES = new Set(['SUPERADMIN', 'ADMIN', 'MANAGER']);

export interface RawDashboardFilterInput {
  readonly timeRange?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly planId?: string;
  readonly status?: string;
  readonly loginRole?: string;
}

function parseIsoDayUtc(raw: string, field: string): Date {
  const clean = raw.trim();
  if (!ISO_DATE_ONLY_RE.test(clean)) {
    throw new SuperadminDashboardOverviewValidationException(`Invalid ${field} format (expected YYYY-MM-DD)`);
  }
  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw new SuperadminDashboardOverviewValidationException(`Invalid calendar date for ${field}`);
  }
  return parsed;
}

function parseOptionalUuid(raw: string | undefined, field: string): string | null {
  const clean = raw?.trim() ?? '';
  if (!clean || clean.toLowerCase() === 'all') return null;
  if (!UUID_RE.test(clean)) {
    throw new SuperadminDashboardOverviewValidationException(`Invalid UUID for ${field}`);
  }
  return clean;
}

export function resolveDashboardFilterCriteria(raw: RawDashboardFilterInput = {}): DashboardFilterCriteria {
  const timeRangeRaw = (raw.timeRange?.trim().toLowerCase() || 'all');
  const timeRange = ALLOWED_TIME_RANGES.has(timeRangeRaw) ? timeRangeRaw : 'all';
  const now = new Date();
  let sinceDate: Date | null = null;
  let untilDate: Date | null = null;

  switch (timeRange) {
    case 'today': {
      sinceDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      untilDate = new Date(sinceDate.getTime() + 86_400_000);
      break;
    }
    case '7d':
      sinceDate = new Date(now.getTime() - 7 * 86_400_000);
      break;
    case '30d':
      sinceDate = new Date(now.getTime() - 30 * 86_400_000);
      break;
    case 'this_month':
      sinceDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      break;
    case 'custom': {
      const startClean = raw.startDate?.trim() ?? '';
      const endClean = raw.endDate?.trim() ?? '';
      if (startClean) sinceDate = parseIsoDayUtc(startClean, 'startDate');
      if (endClean) {
        const endStart = parseIsoDayUtc(endClean, 'endDate');
        untilDate = new Date(endStart.getTime() + 86_400_000);
      }
      if (sinceDate && untilDate && sinceDate.getTime() >= untilDate.getTime()) {
        throw new SuperadminDashboardOverviewValidationException('startDate must be on or before endDate');
      }
      break;
    }
    case 'all':
    default:
      break;
  }

  const statusRaw = raw.status?.trim().toLowerCase() || 'all';
  const status = ALLOWED_STATUSES.has(statusRaw) && statusRaw !== 'all' ? statusRaw : null;
  const loginRoleRaw = raw.loginRole?.trim().toUpperCase() || '';
  const loginRole = ALLOWED_LOGIN_ROLES.has(loginRoleRaw)
    ? (loginRoleRaw as 'SUPERADMIN' | 'ADMIN' | 'MANAGER')
    : null;

  return {
    timeRange,
    sinceDate,
    untilDate,
    libraryId: parseOptionalUuid(raw.libraryId, 'libraryId'),
    branchId: parseOptionalUuid(raw.branchId, 'branchId'),
    planId: parseOptionalUuid(raw.planId, 'planId'),
    status,
    loginRole,
  };
}
