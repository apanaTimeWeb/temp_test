// RESPONSIBILITY: PostgreSQL persistence repository for branches-overview read/write/transfer/close ports.
// FLOW: services -> SuperadminBranchesOverviewRuntimeRepository -> PostgreSQL (branches)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomUUID } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import {
  BranchNotFoundException,
  SuperadminBranchesOverviewException,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';

import type { BranchCreateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import type { BranchCloseWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import type { ManagerTransferWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import type { BranchDirectoryReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import type {
  BranchAuditLogRecord,
  BranchOperatingStatus,
  BranchOverviewDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function unwrapRows(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res) && res.length === 2 && Array.isArray(res[0]) && typeof res[1] === 'number') {
    return res[0] as Record<string, unknown>[];
  }
  return (Array.isArray(res) ? res : []) as Record<string, unknown>[];
}

function mapRow(r: Record<string, unknown> | undefined): BranchOverviewDomainRecord {
  const row = r ?? {};
  const email = row.email ? String(row.email) : '';
  const phone = row.phone ? String(row.phone) : '';
  return {
    id: String(row.id ?? ''),
    libraryId: String(row.library_id ?? ''),
    ...(row.library_name ? { libraryName: String(row.library_name) } : {}),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    city: String(row.city ?? ''),
    state: row.state ? String(row.state) : undefined,
    address: String(row.address ?? ''),
    ...(row.postal_code ? { pinCode: String(row.postal_code) } : {}),
    email,
    phone,
    ...(row.opening_date ? { openingDate: String(row.opening_date).slice(0, 10) } : {}),
    ...(row.working_hours ? { workingHours: String(row.working_hours) } : {}),
    ...(row.weekly_holidays ? { weeklyHolidays: String(row.weekly_holidays) } : {}),
    ...(row.created_at ? { createdAt: new Date(String(row.created_at)).toISOString().slice(0, 10) } : {}),
    capacity: Number(row.capacity ?? 0),
    shiftsCount: Number(row.shifts_count ?? 1),
    ...(row.manager_name ? { managerName: String(row.manager_name) } : { managerName: '' }),
    managerEmail: email,
    managerPhone: phone,
    ...(row.admin_name ? { adminName: String(row.admin_name) } : {}),
    ...(row.admin_email ? { adminEmail: String(row.admin_email) } : {}),
    status: String(row.status ?? 'active') as BranchOperatingStatus,
    allowedModules:
      row.allowed_modules && typeof row.allowed_modules === 'object' && !Array.isArray(row.allowed_modules)
        ? (row.allowed_modules as Record<string, boolean>)
        : { catalog: true, circulation: true, seats: true, fees: true },
    outstandingBooks: 0,
    memberDuesMinor: '0',
    revision: Number(row.revision ?? 0),
  };
}

const BRANCH_RETURNING_COLS =
  'id::text, library_id::text, code, name, city, state, address, postal_code, capacity, shifts_count, email, phone, opening_date, working_hours, weekly_holidays, created_at, status, allowed_modules, revision';

interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

async function runWithOptionalTransaction<T>(
  ds: DataSource,
  fn: (runner: QueryRunnerLike) => Promise<T>,
): Promise<T> {
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (manager) => fn(manager as unknown as QueryRunnerLike));
  }
  return fn(ds as unknown as QueryRunnerLike);
}

async function persistBranchAuditAndOutbox(
  runner: QueryRunnerLike,
  params: {
    actorId: string;
    action: string;
    branchId: string;
    libraryId?: string | null;
    eventType: string;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  let resolvedActorId: string | null = null;
  if (params.actorId && UUID_V4_REGEX.test(params.actorId)) {
    const users = unwrapRows(
      await runner.query(`SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [params.actorId]),
    );
    resolvedActorId = users.length > 0 ? params.actorId : null;
  }
  const requestId = randomUUID();
  const eventId = randomUUID();
  const resolvedAggregateId = UUID_V4_REGEX.test(params.branchId) ? params.branchId : requestId;
  const resolvedLibraryId = params.libraryId && UUID_V4_REGEX.test(params.libraryId) ? params.libraryId : null;

  await runner.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id
     )
     VALUES (gen_random_uuid(), $1, 'SUPERADMIN', $2, CURRENT_TIMESTAMP, 'SUCCESS', 'branch', $3, $4, $5::jsonb, $6)`,
    [resolvedActorId, params.action, params.branchId, requestId, JSON.stringify(params.payload), resolvedLibraryId],
  );
  await runner.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     )
     VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [eventId, params.eventType, resolvedAggregateId, JSON.stringify(params.payload)],
  );
}

@Injectable()
export class SuperadminBranchesOverviewRuntimeRepository
  implements
    BranchDirectoryReadPort,
    BranchCreateWritePort,
    BranchCloseWritePort,
    ManagerTransferWritePort
{
  constructor(@InjectDataSource() private readonly dataSource?: DataSource) {}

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
   * @description Executes listBranches operation.
   * @returns Promise resolving to the operation result.
   */
  async listBranches(filter: unknown) {
    const f = (filter && typeof filter === 'object' ? filter : {}) as {
      page?: number;
      limit?: number;
      status?: string;
      libraryId?: string;
      search?: string;
    };
    const page = Math.max(1, Number(f.page ?? 1));
    const limit = Math.max(1, Math.min(100, Number(f.limit ?? 20)));
    const offset = (page - 1) * limit;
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
      params.push(`%${f.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(b.name ILIKE $${idx} OR b.code ILIKE $${idx} OR b.city ILIKE $${idx} OR COALESCE(b.state, '') ILIKE $${idx} OR COALESCE(l.name, '') ILIKE $${idx})`,
      );
    }
    const whereClause = conditions.join(' AND ');
    const ds = this.assertReady();
    const listParams = [...params, limit, offset];
    const rows = (await ds.query(
      `SELECT b.id::text, b.library_id::text, l.name AS library_name, l.owner_name AS admin_name, l.contact_email AS admin_email,
              mgr.manager_name, b.code, b.name, b.city, b.state, b.address, b.postal_code,
              b.capacity, b.shifts_count, b.email, b.phone, b.opening_date, b.working_hours, b.weekly_holidays, b.created_at,
              b.status, b.allowed_modules, b.revision
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), u.username, u.email, '') AS manager_name
         FROM public.branch_manager_assignments bma
         JOIN public.users u ON u.id = bma.user_id AND u.deleted_at IS NULL
         WHERE bma.branch_id = b.id AND bma.library_id = b.library_id AND bma.ends_at IS NULL AND bma.deleted_at IS NULL
         ORDER BY bma.starts_at DESC
         LIMIT 1
       ) mgr ON TRUE
       WHERE ${whereClause}
       ORDER BY b.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams,
    )) as Record<string, unknown>[];
    const countRows = (await ds.query(
      `SELECT COUNT(*)::int AS total
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       WHERE ${whereClause}`,
      params,
    )) as { total: number }[];
    const total = countRows[0]?.total ?? rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      items: rows.map(mapRow),
      meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    };
  }

  /**
   * @description Lists persisted PostgreSQL audit logs for a branch.
   */
  async listBranchAuditLogs(branchId: string): Promise<readonly BranchAuditLogRecord[]> {
    const ds = this.assertReady();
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
  }

  /**
   * @description Executes createBranch operation.
   * @returns Promise resolving to the operation result.
   */
  async createBranch(actorId: string, _idempotencyKey: string, payload: unknown) {
    const p = payload as {
      name: string;
      code: string;
      libraryId: string;
      city: string;
      state?: string;
      address: string;
      capacity: number;
      shifts: number;
      managerName: string;
      managerPhone: string;
      managerEmail: string;
      openingDate: string;
      workingHours: string;
      weeklyHolidays?: string;
      status: BranchOperatingStatus;
      allowedModules: readonly string[];
    };
    const ds = this.assertReady();
    const id = randomUUID();
    const modulesObj: Record<string, boolean> = {};
    for (const m of p.allowedModules ?? []) modulesObj[m] = true;
    return runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `INSERT INTO public.branches
            (id, library_id, code, name, city, state, address, phone, email, opening_date, working_hours, weekly_holidays, capacity, shifts_count, allowed_modules, status, revision)
           VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14, $15::jsonb, $16, 0)
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [
            id,
            p.libraryId,
            p.code,
            p.name,
            p.city,
            p.state ?? null,
            p.address,
            p.managerPhone,
            p.managerEmail,
            p.openingDate,
            p.workingHours,
            p.weeklyHolidays ?? null,
            p.capacity,
            p.shifts,
            JSON.stringify(modulesObj),
            p.status ?? 'active',
          ],
        ),
      );
      await persistBranchAuditAndOutbox(runner, {
        actorId,
        action: 'CREATE',
        branchId: id,
        libraryId: p.libraryId,
        eventType: 'superadmin.branches.created',
        payload: { branchCode: p.code, branchName: p.name, details: `Created branch "${p.name}" (${p.code}) with capacity ${p.capacity}` },
      });
      return { ...mapRow(rows[0]), managerName: p.managerName };
    });
  }

  /**
   * @description Executes closeBranch operation.
   * @returns Promise resolving to the operation result.
   */
  async closeBranch(actorId: string, _idempotencyKey: string, payload: unknown) {
    const ds = this.assertReady();
    const p = payload as { branchId: string; closureNotes: string };
    return runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET status = 'closed', closure_notes = $2, closed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [p.branchId, p.closureNotes],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(p.branchId);
      const mapped = mapRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId,
        action: 'CLOSE',
        branchId: mapped.id,
        libraryId: mapped.libraryId,
        eventType: 'superadmin.branches.closed',
        payload: { branchCode: mapped.code, branchName: mapped.name, reason: p.closureNotes, details: 'Soft-closed branch cleanly.' },
      });
      return mapped;
    });
  }

  /**
   * @description Executes transferManager operation.
   * @returns Promise resolving to the operation result.
   */
  async transferManager(actorId: string, _idempotencyKey: string, payload: unknown) {
    const ds = this.assertReady();
    const p = payload as { branchId: string; newManagerName: string; newManagerEmail: string; newManagerPhone?: string; reason?: string };
    return runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET email = $2, phone = COALESCE(NULLIF($3, ''), phone), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [p.branchId, p.newManagerEmail, p.newManagerPhone ?? ''],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(p.branchId);
      const mapped = mapRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId,
        action: 'TRANSFER_MANAGER',
        branchId: mapped.id,
        libraryId: mapped.libraryId,
        eventType: 'superadmin.branches.manager_transferred',
        payload: {
          branchCode: mapped.code,
          branchName: mapped.name,
          reason: p.reason ?? '',
          details: `Branch manager updated to "${p.newManagerName}" (${p.newManagerEmail})`,
        },
      });
      return { ...mapped, managerName: p.newManagerName };
    });
  }

  /**
   * @description Updates mutable branch metadata fields in public.branches.
   * @returns Promise resolving to the updated BranchOverviewDomainRecord.
   */
  async updateBranch(
    actorId: string,
    branchId: string,
    payload: {
      name?: string;
      city?: string;
      state?: string;
      address?: string;
      pinCode?: string;
      postalCode?: string;
      phone?: string;
      email?: string;
      capacity?: number;
      workingHours?: string;
      weeklyHolidays?: string;
      allowedModules?: Record<string, boolean> | string[];
    },
  ): Promise<BranchOverviewDomainRecord> {
    const ds = this.assertReady();
    let normalizedModules: Record<string, boolean> | null = null;
    if (Array.isArray(payload.allowedModules)) {
      normalizedModules = {};
      for (const key of payload.allowedModules) {
        normalizedModules[String(key)] = true;
      }
    } else if (payload.allowedModules && typeof payload.allowedModules === 'object') {
      normalizedModules = payload.allowedModules;
    }
    const modulesJson = normalizedModules !== null ? JSON.stringify(normalizedModules) : null;
    const postalCode = payload.postalCode ?? payload.pinCode ?? null;
    return runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET name = COALESCE($2, name),
               city = COALESCE($3, city),
               state = COALESCE($4, state),
               address = COALESCE($5, address),
               capacity = COALESCE($6, capacity),
               working_hours = COALESCE($7, working_hours),
               weekly_holidays = COALESCE($8, weekly_holidays),
               allowed_modules = COALESCE($9::jsonb, allowed_modules),
               postal_code = COALESCE($10, postal_code),
               phone = COALESCE($11, phone),
               email = COALESCE($12, email),
               revision = revision + 1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [
            branchId,
            payload.name ?? null,
            payload.city ?? null,
            payload.state ?? null,
            payload.address ?? null,
            payload.capacity ?? null,
            payload.workingHours ?? null,
            payload.weeklyHolidays ?? null,
            modulesJson,
            postalCode,
            payload.phone ?? null,
            payload.email ?? null,
          ],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId,
        action: 'EDIT',
        branchId: mapped.id,
        libraryId: mapped.libraryId,
        eventType: 'superadmin.branches.updated',
        payload: { branchCode: mapped.code, branchName: mapped.name, details: 'Branch profile & operational settings updated.' },
      });
      return mapped;
    });
  }

  /**
   * @description Updates operational status of a branch in public.branches.
   * @returns Promise resolving to the updated BranchOverviewDomainRecord.
   */
  async updateBranchStatus(
    actorId: string,
    branchId: string,
    status: BranchOperatingStatus,
    reason?: string,
  ): Promise<BranchOverviewDomainRecord> {
    const ds = this.assertReady();
    return runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET status = $2,
               closure_notes = COALESCE($3, closure_notes),
               closed_at = CASE WHEN $2 = 'closed' THEN CURRENT_TIMESTAMP ELSE NULL END,
               revision = revision + 1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [branchId, status, reason ?? null],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId,
        action: status.toUpperCase(),
        branchId: mapped.id,
        libraryId: mapped.libraryId,
        eventType: `superadmin.branches.status.${status}`,
        payload: {
          branchCode: mapped.code,
          branchName: mapped.name,
          ...(reason ? { reason } : {}),
          details: `Branch status changed to ${status}`,
        },
      });
      return mapped;
    });
  }
}
