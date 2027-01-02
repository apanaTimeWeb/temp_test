// RESPONSIBILITY: Fail-closed PostgreSQL repository facade for branches-overview read/write/transfer/close ports (Rule 75 <= 200 lines).
// FLOW: services -> SuperadminBranchesOverviewRuntimeRepository -> runtime-helpers / runtime-write -> PostgreSQL (branches, audit_logs, outbox_events)

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';
import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import {
  ALLOWED_RUNTIME_SORT_COLUMNS,
  escapeLikePattern,
  mapBranchDbError,
  mapBranchRow,
  unwrapRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime-helpers.js';
import {
  execCloseBranch,
  execCreateBranch,
  execUpdateBranch,
  execUpdateBranchStatus,
  type BranchCreatePayload,
  type BranchUpdatePayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime-write.repository.js';

import type { BranchCloseWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import type { BranchCreateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import type { BranchDirectoryReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import type {
  BranchAuditLogRecord,
  BranchOperatingStatus,
  BranchOverviewDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

@Injectable()
export class SuperadminBranchesOverviewRuntimeRepository
  implements
    BranchDirectoryReadPort,
    BranchCreateWritePort,
    BranchCloseWritePort
{
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource, @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminBranchesOverviewException(
        'BRANCHES.OVERVIEW.INTERNAL_ERROR',
        'PostgreSQL DataSource is not initialized for branches-overview.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return this.dataSource;
  }

  /**
   * Lists paginated branches with allowlisted sorting, escaped ILIKE search, and soft-delete isolation.
   */
  async listBranches(filter: unknown) {
    const f = (filter && typeof filter === 'object' ? filter : {}) as {
      page?: number;
      limit?: number;
      status?: string;
      libraryId?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: string;
    };
    const page = Math.max(1, Number.isFinite(Number(f.page)) ? Number(f.page) : 1);
    const limit = Math.max(1, Math.min(100, Number.isFinite(Number(f.limit)) ? Number(f.limit) : 20));
    const offset = (page - 1) * limit;
    const sortCol = (f.sortBy && Object.hasOwn(ALLOWED_RUNTIME_SORT_COLUMNS, f.sortBy))
      ? ALLOWED_RUNTIME_SORT_COLUMNS[f.sortBy]
      : 'b.created_at';
    const sortDir = f.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const conditions: string[] = ['b.deleted_at IS NULL'];
    const params: unknown[] = [];

    if (f.libraryId) {
      params.push(f.libraryId);
      conditions.push(`b.library_id = $${params.length}::uuid`);
    }
    if (f.status) {
      params.push(f.status);
      conditions.push(`b.status = $${params.length}`);
    }
    if (f.search && f.search.trim().length > 0) {
      params.push(escapeLikePattern(f.search.trim()));
      const idx = params.length;
      conditions.push(
        `(b.name ILIKE $${idx} ESCAPE '\\' OR b.code ILIKE $${idx} ESCAPE '\\' OR b.city ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.state, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(l.name, '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    const whereClause = conditions.join(' AND ');
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT b.id::text, b.library_id::text, l.name AS library_name,
                COALESCE(NULLIF(BTRIM(l.owner_name), ''), adm.admin_name) AS admin_name,
                COALESCE(NULLIF(BTRIM(l.contact_email), ''), adm.admin_email) AS admin_email,
                b.code, b.name, b.city, b.state, b.address, b.postal_code,
                b.capacity, b.shifts_count, b.email, b.phone, b.opening_date, b.working_hours, b.weekly_holidays, b.created_at,
                b.status, b.allowed_modules, b.revision,
                (SELECT COUNT(*)::int FROM public.admin_seats st WHERE st.branch_id = b.id AND st.library_id = b.library_id AND st.deleted_at IS NULL) AS configured_seats,
                (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.branch_id = b.id AND m.library_id = b.library_id AND m.deleted_at IS NULL AND UPPER(COALESCE(m.status::text, 'ACTIVE')) IN ('ACTIVE', 'TRIAL')) AS active_members,
                COALESCE((SELECT SUM(GREATEST(COALESCE(m.due_fee_minor, 0), 0))::bigint FROM public.admin_members m WHERE m.branch_id = b.id AND m.library_id = b.library_id AND m.deleted_at IS NULL AND UPPER(COALESCE(m.currency, 'INR')) = 'INR'), 0)::text AS member_dues_minor
         FROM public.branches b
         INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
         LEFT JOIN LATERAL (
           SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), u.email) AS admin_name, u.email AS admin_email
           FROM public.role_user_assignments rua
           JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
           JOIN public.users u ON u.id = rua.user_id AND u.deleted_at IS NULL
           WHERE rua.library_id = b.library_id AND rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'
             AND UPPER(COALESCE(u.status::text, 'ACTIVE')) = 'ACTIVE' AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
           ORDER BY rua.created_at ASC LIMIT 1
         ) adm ON TRUE
         WHERE ${whereClause}
         ORDER BY ${sortCol} ${sortDir}, b.id ${sortDir}
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as Record<string, unknown>[];
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total
         FROM public.branches b
         INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
         WHERE ${whereClause}`,
        params,
      )) as { total?: number }[];
      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        items: rows.map(mapBranchRow),
        meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      };
    } catch (error: unknown) {
      throw mapBranchDbError(error, 'Failed to query branch directory from PostgreSQL.');
    }
  }

  /**
   * Lists persisted PostgreSQL audit logs for a specific branch.
   */
  async listBranchAuditLogs(branchId: string): Promise<readonly BranchAuditLogRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = unwrapRows(
        await ds.query(
          `SELECT id::text AS id, actor_role, operation AS action, resource_id AS target_id, new_value, occurred_at AS created_at
           FROM public.audit_logs
           WHERE resource_type = 'branch' AND resource_id = $1
           ORDER BY occurred_at DESC
           LIMIT 50`,
          [branchId],
        ),
      );
      return rows.map((r) => {
        const val = (r.new_value && typeof r.new_value === 'object' ? r.new_value : {}) as Record<string, unknown>;
        const actionLabel = String(r.action ?? 'UPDATE');
        return {
          id: String(r.id ?? ''),
          branchId,
          branchCode: String(val.branchCode ?? ''),
          branchName: String(val.branchName ?? ''),
          action: actionLabel,
          performedBy: String(r.actor_role ?? 'SUPERADMIN'),
          timestamp: r.created_at ? new Date(String(r.created_at)).toISOString().slice(0, 16).replace('T', ' ') : '',
          details: String(val.details ?? (actionLabel || 'Branch updated')),
          ...(val.reason ? { reason: String(val.reason) } : {}),
        };
      });
    } catch (error: unknown) {
      throw mapBranchDbError(error, 'Failed to query branch audit logs from PostgreSQL.');
    }
  }

  async createBranch(actorId: string, _idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord> {
    return execCreateBranch(this.assertReady(), actorId, payload as BranchCreatePayload, this.quotaPolicy);
  }

  async closeBranch(actorId: string, _idempotencyKey: string, payload: unknown): Promise<BranchOverviewDomainRecord> {
    const p = payload as { branchId: string; closureNotes: string; forceOverride?: boolean };
    return execCloseBranch(this.assertReady(), actorId, p.branchId, p.closureNotes, Boolean(p.forceOverride));
  }

  async updateBranch(actorId: string, branchId: string, payload: BranchUpdatePayload): Promise<BranchOverviewDomainRecord> {
    return execUpdateBranch(this.assertReady(), actorId, branchId, payload);
  }

  async updateBranchStatus(actorId: string, branchId: string, status: BranchOperatingStatus, reason?: string, expectedRevision?: number): Promise<BranchOverviewDomainRecord> {
    return execUpdateBranchStatus(this.assertReady(), actorId, branchId, status, reason, expectedRevision, this.quotaPolicy);
  }
}
