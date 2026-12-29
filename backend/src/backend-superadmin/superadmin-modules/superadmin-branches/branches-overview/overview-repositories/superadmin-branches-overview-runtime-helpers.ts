// RESPONSIBILITY: Shared PostgreSQL row mapping, LIKE escaping, sorting allowlist, and atomic audit/outbox helpers for branches-overview.
// FLOW: RuntimeRepository / RuntimeWriteRepository -> superadmin-branches-overview-runtime-helpers.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';
import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import type { BranchOperatingStatus, BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BRANCH_RETURNING_COLS =
  'id::text, library_id::text, code, name, city, state, address, postal_code, capacity, shifts_count, email, phone, opening_date, working_hours, weekly_holidays, created_at, status, allowed_modules, revision';
export const ALLOWED_RUNTIME_SORT_COLUMNS: Readonly<Record<string, string>> = Object.freeze({
  id: 'b.id', code: 'b.code', name: 'b.name', city: 'b.city', status: 'b.status', createdAt: 'b.created_at', updatedAt: 'b.updated_at',
});

export interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function unwrapRows(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res) && res.length === 2 && Array.isArray(res[0]) && typeof res[1] === 'number') {
    return res[0] as Record<string, unknown>[];
  }
  return (Array.isArray(res) ? res : []) as Record<string, unknown>[];
}

export function escapeLikePattern(raw: string): string {
  return `%${raw.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export function mapBranchRow(r: Record<string, unknown> | undefined): BranchOverviewDomainRecord {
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
    configuredSeats: Number(row.configured_seats ?? 0),
    activeMembers: Number(row.active_members ?? 0),
    shiftsCount: Number(row.shifts_count ?? 1),
    managerName: '',
    managerEmail: '',
    managerPhone: '',
    ...(row.admin_name ? { adminName: String(row.admin_name) } : {}),
    ...(row.admin_email ? { adminEmail: String(row.admin_email) } : {}),
    status: String(row.status ?? 'active') as BranchOperatingStatus,
    allowedModules:
      row.allowed_modules && typeof row.allowed_modules === 'object' && !Array.isArray(row.allowed_modules)
        ? (row.allowed_modules as Record<string, boolean>)
        : { catalog: true, circulation: true, seats: true, fees: true },
    outstandingBooks: 0,
    memberDuesMinor: String(row.member_dues_minor ?? '0'),
    revision: Number(row.revision ?? 0),
  };
}

export async function runWithOptionalTransaction<T>(ds: DataSource, fn: (runner: QueryRunnerLike) => Promise<T>): Promise<T> {
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (manager) => fn(manager as unknown as QueryRunnerLike));
  }
  return fn(ds as unknown as QueryRunnerLike);
}

export function mapBranchDbError(error: unknown, fallbackMessage: string): SuperadminBranchesOverviewException {
  if (error instanceof SuperadminBranchesOverviewException) return error;
  if (error instanceof HttpException) {
    const resp = error.getResponse();
    const obj = resp && typeof resp === 'object' ? (resp as Record<string, unknown>) : null;
    const errCode = typeof obj?.errorCode === 'string' && obj.errorCode.trim() ? obj.errorCode.trim() : 'BRANCHES.OVERVIEW.POLICY_DENIED';
    const msg = typeof obj?.message === 'string' && obj.message.trim() ? obj.message.trim() : error.message;
    return new SuperadminBranchesOverviewException(errCode, msg, error.getStatus());
  }
  const errObj = error as { code?: string; driverError?: { code?: string } } | null;
  const code = errObj?.code ?? errObj?.driverError?.code;
  if (code === '23505') {
    return new SuperadminBranchesOverviewException(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.CODE_DUPLICATE, 'Branch code already exists for this library.', HttpStatus.CONFLICT);
  }
  if (code === '22P02') {
    return new SuperadminBranchesOverviewException(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.VALIDATION_FAILED, 'Invalid identifier or parameter format.', HttpStatus.BAD_REQUEST);
  }
  return new SuperadminBranchesOverviewException('BRANCHES.OVERVIEW.INTERNAL_ERROR', fallbackMessage, HttpStatus.INTERNAL_SERVER_ERROR);
}

export async function persistBranchAuditAndOutbox(
  runner: QueryRunnerLike,
  params: { actorId: string; action: string; branchId: string; libraryId?: string | null; eventType: string; payload: Record<string, unknown> },
): Promise<void> {
  let resolvedActorId: string | null = null;
  if (params.actorId && UUID_REGEX.test(params.actorId)) {
    const users = unwrapRows(await runner.query('SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [params.actorId]));
    resolvedActorId = users.length > 0 ? params.actorId : null;
  }
  const requestId = randomUUID();
  const eventId = randomUUID();
  const resolvedAggregateId = UUID_REGEX.test(params.branchId) ? params.branchId : requestId;
  let resolvedLibraryId: string | null = null;
  if (params.libraryId && UUID_REGEX.test(params.libraryId)) {
    const libs = unwrapRows(await runner.query('SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1', [params.libraryId]));
    resolvedLibraryId = libs.length > 0 ? params.libraryId : null;
  }
  await runner.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id)
     VALUES (gen_random_uuid(), $1, 'SUPERADMIN', $2, CURRENT_TIMESTAMP, 'SUCCESS', 'branch', $3, $4, $5::jsonb, $6)`,
    [resolvedActorId, params.action, params.branchId, requestId, JSON.stringify(params.payload), resolvedLibraryId],
  );
  await runner.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [eventId, params.eventType, resolvedAggregateId, JSON.stringify(params.payload)],
  );
}
