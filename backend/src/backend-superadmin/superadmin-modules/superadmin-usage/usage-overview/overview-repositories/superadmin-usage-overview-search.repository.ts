// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for usage-overview (SQL filtering & pagination).
// FLOW: UsageOverview Query Services -> SuperadminUsageOverviewSearchRepository -> PostgreSQL (superadmin_usage_overview_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import type {
  LibraryUsageRecord,
  UsageOverviewListQueryFilters,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

const METRIC_COLUMNS = [
  'branch_usage',
  'admin_usage',
  'staff_usage',
  'member_usage',
  'storage_usage',
  'sms_usage',
  'whatsapp_usage',
  'email_usage',
  'api_usage',
  'export_usage',
  'backup_usage',
  'file_upload_usage',
] as const;

const USAGE_SELECT_COLUMNS =
  'id, name, plan_name, plan_id, overage_policy, has_pending_request, pending_request_note, branch_usage, admin_usage, staff_usage, member_usage, storage_usage, sms_usage, whatsapp_usage, email_usage, api_usage, export_usage, backup_usage, file_upload_usage';

interface UsageOverviewRow {
  readonly id: string;
  readonly name: string;
  readonly plan_name: string;
  readonly plan_id: string;
  readonly overage_policy: LibraryUsageRecord['overagePolicy'];
  readonly has_pending_request: boolean;
  readonly pending_request_note: string | null;
  readonly branch_usage: LibraryUsageRecord['branchUsage'];
  readonly admin_usage: LibraryUsageRecord['adminUsage'];
  readonly staff_usage: LibraryUsageRecord['staffUsage'];
  readonly member_usage: LibraryUsageRecord['memberUsage'];
  readonly storage_usage: LibraryUsageRecord['storageUsage'];
  readonly sms_usage: LibraryUsageRecord['smsUsage'];
  readonly whatsapp_usage: LibraryUsageRecord['whatsappUsage'];
  readonly email_usage: LibraryUsageRecord['emailUsage'];
  readonly api_usage: LibraryUsageRecord['apiUsage'];
  readonly export_usage: LibraryUsageRecord['exportUsage'];
  readonly backup_usage: LibraryUsageRecord['backupUsage'];
  readonly file_upload_usage: LibraryUsageRecord['fileUploadUsage'];
}

function mapUsageRow(row: UsageOverviewRow): LibraryUsageRecord {
  return {
    id: row.id,
    name: row.name,
    planName: row.plan_name,
    planId: row.plan_id,
    overagePolicy: row.overage_policy,
    hasPendingRequest: Boolean(row.has_pending_request),
    ...(row.pending_request_note ? { pendingRequestNote: row.pending_request_note } : {}),
    branchUsage: row.branch_usage,
    adminUsage: row.admin_usage,
    staffUsage: row.staff_usage,
    memberUsage: row.member_usage,
    storageUsage: row.storage_usage,
    smsUsage: row.sms_usage,
    whatsappUsage: row.whatsapp_usage,
    emailUsage: row.email_usage,
    apiUsage: row.api_usage,
    exportUsage: row.export_usage,
    backupUsage: row.backup_usage,
    fileUploadUsage: row.file_upload_usage,
  };
}

@Injectable()
export class SuperadminUsageOverviewSearchRepository implements UsageOverviewRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.DATASOURCE_UNAVAILABLE');
  }

  async allAsync(): Promise<readonly LibraryUsageRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USAGE_SELECT_COLUMNS} FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as UsageOverviewRow[];
      return rows.map((r) => mapUsageRow(r));
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USAGE_SELECT_COLUMNS} FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [libraryId],
      )) as UsageOverviewRow[];
      return rows[0] ? mapUsageRow(rows[0]) : null;
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listAsync(filters: UsageOverviewListQueryFilters): Promise<{
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    const search = filters.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR name ILIKE ${p} OR plan_name ILIKE ${p})`,
      );
    }

    const planTier = filters.planTier?.trim();
    if (planTier && planTier.toUpperCase() !== 'ALL') {
      params.push(`%${planTier}%`);
      conditions.push(`plan_name ILIKE $${params.length}`);
    }

    const policy = filters.overagePolicy?.trim();
    if (policy && policy !== 'ALL') {
      params.push(policy);
      conditions.push(`overage_policy = $${params.length}`);
    }

    if (typeof filters.hasPendingRequest === 'boolean') {
      params.push(filters.hasPendingRequest);
      conditions.push(`has_pending_request = $${params.length}`);
    }

    const severity = filters.severity?.trim();
    if (severity && severity !== 'ALL') {
      params.push(severity);
      const p = `$${params.length}`;
      const statusChecks = METRIC_COLUMNS.map(
        (col) => `COALESCE(${col}->>'status', '') = ${p}`,
      ).join(' OR ');
      conditions.push(`(${statusChecks})`);
    }

    const whereClause = conditions.join(' AND ');
    const offset = (filters.page - 1) * filters.limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_usage_overview_records WHERE ${whereClause}`,
        params,
      )) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const pageParams = [...params, filters.limit, offset];
      const itemRows = (await ds.query(
        `SELECT ${USAGE_SELECT_COLUMNS}
         FROM public.superadmin_usage_overview_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as UsageOverviewRow[];

      return {
        items: itemRows.map((row) => mapUsageRow(row)),
        total,
        page: filters.page,
        limit: filters.limit,
      };
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
