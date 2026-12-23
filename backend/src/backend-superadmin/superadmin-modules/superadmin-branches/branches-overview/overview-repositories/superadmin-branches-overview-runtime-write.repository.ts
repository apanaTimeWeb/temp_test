// RESPONSIBILITY: Transactional PostgreSQL write operations for branches-overview using canonical domain events (Rule 50 & Rule 75).
// FLOW: SuperadminBranchesOverviewRuntimeRepository -> superadmin-branches-overview-runtime-write.repository.ts -> PostgreSQL (branches, audit_logs, outbox_events)

import { randomBytes, randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_BRANCHES_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-events.constants.js';
import { BranchNotFoundException, SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { BRANCH_RETURNING_COLS, mapBranchDbError, mapBranchRow, persistBranchAuditAndOutbox, runWithOptionalTransaction, unwrapRows } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime-helpers.js';
import type { BranchOperatingStatus, BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export interface BranchCreatePayload {
  name: string; code?: string; libraryId: string; city: string; state?: string; address: string;
  capacity: number; shifts: number; managerName: string; managerPhone: string; managerEmail: string;
  openingDate: string; workingHours: string; weeklyHolidays?: string; status: BranchOperatingStatus; allowedModules: readonly string[];
}
export interface BranchUpdatePayload {
  name?: string; city?: string; state?: string; address?: string; pinCode?: string; postalCode?: string;
  phone?: string; email?: string; capacity?: number; shifts?: number; workingHours?: string;
  weeklyHolidays?: string; allowedModules?: Record<string, boolean> | string[];
}

async function generateUniqueBranchCode(runner: { query(sql: string, params?: unknown[]): Promise<unknown> }, city: string): Promise<string> {
  const letters = city.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  const prefix = `BR-${letters.length >= 2 ? letters : 'GEN'}`;
  await runner.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['branch_code_gen']);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `${prefix}-${randomBytes(2).toString('hex').toUpperCase()}`;
    const existing = unwrapRows(await runner.query('SELECT 1 FROM public.branches WHERE UPPER(btrim(code)) = $1 AND deleted_at IS NULL LIMIT 1', [candidate]));
    if (existing.length === 0) return candidate;
  }
  throw new SuperadminBranchesOverviewException('BRANCHES.CODE.GENERATION_FAILED', 'Unable to allocate unique branch code.', HttpStatus.CONFLICT);
}

export async function execCreateBranch(ds: DataSource, actorId: string, p: BranchCreatePayload): Promise<BranchOverviewDomainRecord> {
  const id = randomUUID();
  const modulesObj: Record<string, boolean> = {};
  for (const m of p.allowedModules ?? []) modulesObj[m] = true;
  const explicitCode = typeof p.code === 'string' && p.code.trim().length > 0 ? p.code.trim().toUpperCase() : undefined;
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const resolvedCode = explicitCode ?? (await generateUniqueBranchCode(runner, p.city));
      const rows = unwrapRows(
        await runner.query(
          `INSERT INTO public.branches
            (id, library_id, code, name, city, state, address, phone, email, opening_date, working_hours, weekly_holidays, capacity, shifts_count, allowed_modules, status, revision)
           VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14, $15::jsonb, $16, 0)
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [id, p.libraryId, resolvedCode, p.name, p.city, p.state ?? null, p.address, p.managerPhone, p.managerEmail, p.openingDate, p.workingHours, p.weeklyHolidays ?? null, p.capacity, p.shifts, JSON.stringify(modulesObj), p.status ?? 'active'],
        ),
      );
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'CREATE', branchId: id, libraryId: p.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CREATED,
        payload: { branchCode: resolvedCode, branchName: p.name, details: `Created branch "${p.name}" (${resolvedCode}) with capacity ${p.capacity}` },
      });
      return { ...mapBranchRow(rows[0]), managerName: p.managerName };
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to create branch in PostgreSQL.');
  }
}

export async function execCloseBranch(ds: DataSource, actorId: string, branchId: string, closureNotes: string): Promise<BranchOverviewDomainRecord> {
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET status = 'closed', closure_notes = $2, closed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'closed'
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [branchId, closureNotes],
        ),
      );
      if (rows.length === 0) {
        const existing = unwrapRows(await runner.query('SELECT status FROM public.branches WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [branchId]));
        if (existing.length === 0) throw new BranchNotFoundException(branchId);
        throw new SuperadminBranchesOverviewException('BRANCHES.BRANCH.ALREADY_CLOSED', `Branch ${branchId} is already closed.`, HttpStatus.CONFLICT);
      }
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'CLOSE', branchId: mapped.id, libraryId: mapped.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CLOSED,
        payload: { branchCode: mapped.code, branchName: mapped.name, reason: closureNotes, details: 'Soft-closed branch cleanly.' },
      });
      return mapped;
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to close branch in PostgreSQL.');
  }
}

export async function execTransferManager(
  ds: DataSource,
  actorId: string,
  p: { branchId: string; newManagerName: string; newManagerEmail: string; newManagerPhone?: string; reason?: string },
): Promise<BranchOverviewDomainRecord> {
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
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
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'TRANSFER_MANAGER', branchId: mapped.id, libraryId: mapped.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.MANAGER_TRANSFERRED,
        payload: { branchCode: mapped.code, branchName: mapped.name, reason: p.reason ?? '', details: `Branch manager updated to "${p.newManagerName}" (${p.newManagerEmail})` },
      });
      return { ...mapped, managerName: p.newManagerName };
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to transfer branch manager in PostgreSQL.');
  }
}

export async function execUpdateBranch(ds: DataSource, actorId: string, branchId: string, p: BranchUpdatePayload): Promise<BranchOverviewDomainRecord> {
  let normalizedModules: Record<string, boolean> | null = null;
  if (Array.isArray(p.allowedModules)) {
    normalizedModules = {};
    for (const key of p.allowedModules) normalizedModules[String(key)] = true;
  } else if (p.allowedModules && typeof p.allowedModules === 'object') {
    normalizedModules = p.allowedModules;
  }
  const modulesJson = normalizedModules !== null ? JSON.stringify(normalizedModules) : null;
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET name = COALESCE($2, name), city = COALESCE($3, city), state = COALESCE($4, state), address = COALESCE($5, address),
               capacity = COALESCE($6, capacity), working_hours = COALESCE($7, working_hours), weekly_holidays = COALESCE($8, weekly_holidays),
               allowed_modules = COALESCE($9::jsonb, allowed_modules), postal_code = COALESCE($10, postal_code),
               phone = COALESCE($11, phone), email = COALESCE($12, email), shifts_count = COALESCE($13, shifts_count),
               revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [branchId, p.name ?? null, p.city ?? null, p.state ?? null, p.address ?? null, p.capacity ?? null, p.workingHours ?? null, p.weeklyHolidays ?? null, modulesJson, p.postalCode ?? p.pinCode ?? null, p.phone ?? null, p.email ?? null, p.shifts ?? null],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'EDIT', branchId: mapped.id, libraryId: mapped.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_UPDATED,
        payload: { branchCode: mapped.code, branchName: mapped.name, details: 'Branch profile & operational settings updated.' },
      });
      return mapped;
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to update branch in PostgreSQL.');
  }
}

export async function execUpdateBranchStatus(ds: DataSource, actorId: string, branchId: string, status: BranchOperatingStatus, reason?: string): Promise<BranchOverviewDomainRecord> {
  const eventType = status === 'closed' ? SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CLOSED : SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_STATUS_CHANGED;
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET status = $2, closure_notes = COALESCE($3, closure_notes),
               closed_at = CASE WHEN $2 = 'closed' THEN CURRENT_TIMESTAMP ELSE NULL END,
               revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [branchId, status, reason ?? null],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: status.toUpperCase(), branchId: mapped.id, libraryId: mapped.libraryId, eventType,
        payload: { branchCode: mapped.code, branchName: mapped.name, ...(reason ? { reason } : {}), details: `Branch status changed to ${status}` },
      });
      return mapped;
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to update branch status in PostgreSQL.');
  }
}
