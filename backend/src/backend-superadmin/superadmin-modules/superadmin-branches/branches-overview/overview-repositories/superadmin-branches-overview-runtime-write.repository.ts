// RESPONSIBILITY: Transactional PostgreSQL write operations for branches-overview using canonical domain events (Rule 50 & Rule 75).
// FLOW: SuperadminBranchesOverviewRuntimeRepository -> superadmin-branches-overview-runtime-write.repository.ts -> PostgreSQL (branches, audit_logs, outbox_events)

import { randomBytes, randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-events.constants.js';
import { BranchCloseSafetyException, BranchNotFoundException, SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { BRANCH_RETURNING_COLS, mapBranchDbError, mapBranchRow, persistBranchAuditAndOutbox, runWithOptionalTransaction, unwrapRows } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime-helpers.js';
import type { BranchOperatingStatus, BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export interface BranchCreatePayload {
  name: string; code?: string; libraryId: string; city: string; state?: string; address: string;
  phone?: string; email?: string; capacity?: number | null; shifts?: number;
  managerName?: string; managerPhone?: string; managerEmail?: string;
  openingDate: string; workingHours: string; weeklyHolidays?: string; status: BranchOperatingStatus; allowedModules: readonly string[];
}
export interface BranchUpdatePayload {
  name?: string; city?: string; state?: string; address?: string | null; pinCode?: string | null; postalCode?: string | null;
  phone?: string | null; email?: string | null; capacity?: number; shifts?: number; workingHours?: string;
  weeklyHolidays?: string; allowedModules?: Record<string, boolean> | string[]; expectedRevision?: number;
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

export async function execCreateBranch(ds: DataSource, actorId: string, p: BranchCreatePayload, quotaPolicy?: CoreQuotaPolicyService): Promise<BranchOverviewDomainRecord> {
  const id = randomUUID();
  const modulesObj: Record<string, boolean> = {};
  for (const m of p.allowedModules ?? []) modulesObj[m] = true;
  const explicitCode = typeof p.code === 'string' && p.code.trim().length > 0 ? p.code.trim().toUpperCase() : undefined;
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      if (quotaPolicy) await quotaPolicy.assertCanCreate({ executor: runner, libraryId: p.libraryId, resource: 'BRANCHES', delta: 1, enforceBlock: true });
      const resolvedCode = explicitCode ?? (await generateUniqueBranchCode(runner, p.city));
      const resolvedPhone = (p.phone ?? p.managerPhone ?? '').trim() || null;
      const resolvedEmail = (p.email ?? p.managerEmail ?? '').trim() || null;
      const resolvedCapacity = typeof p.capacity === 'number' && Number.isFinite(p.capacity) ? p.capacity : null;
      const rows = unwrapRows(
        await runner.query(
          `INSERT INTO public.branches
            (id, library_id, code, name, city, state, address, phone, email, opening_date, working_hours, weekly_holidays, capacity, shifts_count, allowed_modules, status, revision)
           VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14, $15::jsonb, $16, 0)
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [id, p.libraryId, resolvedCode, p.name, p.city, p.state ?? null, p.address ?? null, resolvedPhone, resolvedEmail, p.openingDate, p.workingHours, p.weeklyHolidays ?? null, resolvedCapacity, p.shifts ?? 2, JSON.stringify(modulesObj), p.status ?? 'active'],
        ),
      );
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'CREATE', branchId: id, libraryId: p.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CREATED,
        payload: { branchCode: resolvedCode, branchName: p.name, details: `Created branch "${p.name}" (${resolvedCode}) under library plan quotas` },
      });
      const mapped = mapBranchRow(rows[0]);
      return p.managerName ? { ...mapped, managerName: p.managerName } : mapped;
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to create branch in PostgreSQL.');
  }
}

async function readBranchDuesMinor(runner: { query(sql: string, params?: unknown[]): Promise<unknown> }, branchId: string, libraryId: string): Promise<bigint> {
  const duesRows = unwrapRows(
    await runner.query(`SELECT COALESCE(SUM(GREATEST(COALESCE(due_fee_minor, 0), 0)), 0)::text AS dues_minor FROM public.admin_members WHERE branch_id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`, [branchId, libraryId]),
  );
  return BigInt(String(duesRows[0]?.dues_minor ?? '0'));
}

export async function execCloseBranch(ds: DataSource, actorId: string, branchId: string, closureNotes: string, forceOverride = false): Promise<BranchOverviewDomainRecord> {
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const locked = unwrapRows(await runner.query('SELECT library_id::text AS library_id, status FROM public.branches WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE', [branchId]));
      if (locked.length === 0) throw new BranchNotFoundException(branchId);
      if (String(locked[0]?.status ?? '').trim().toLowerCase() === 'closed') throw new SuperadminBranchesOverviewException('BRANCHES.BRANCH.ALREADY_CLOSED', `Branch ${branchId} is already closed.`, HttpStatus.CONFLICT);
      const lockedLibId = String(locked[0]?.library_id ?? '');
      const realDuesMinor = await readBranchDuesMinor(runner, branchId, lockedLibId);
      if (!forceOverride && realDuesMinor > 0n) throw new BranchCloseSafetyException(branchId, 0, realDuesMinor.toString());
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET status = 'closed', closure_notes = $2, closed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND library_id = $3::uuid AND deleted_at IS NULL AND LOWER(COALESCE(status, 'active')) <> 'closed'
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [branchId, closureNotes, lockedLibId],
        ),
      );
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, {
        actorId, action: 'CLOSE', branchId: mapped.id, libraryId: mapped.libraryId,
        eventType: SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CLOSED,
        payload: { branchCode: mapped.code, branchName: mapped.name, reason: closureNotes, forceOverride, realDuesMinor: realDuesMinor.toString(), details: forceOverride ? 'Force-closed via SuperAdmin software override.' : 'Soft-closed branch cleanly.' },
      });
      return mapped;
    });
  } catch (error: unknown) {
    throw mapBranchDbError(error, 'Failed to close branch in PostgreSQL.');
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
  const hasAddress = Object.hasOwn(p, 'address') && p.address !== undefined;
  const hasPostalCode = (Object.hasOwn(p, 'postalCode') && p.postalCode !== undefined) || (Object.hasOwn(p, 'pinCode') && p.pinCode !== undefined);
  const hasPhone = Object.hasOwn(p, 'phone') && p.phone !== undefined;
  const hasEmail = Object.hasOwn(p, 'email') && p.email !== undefined;
  const postalVal = p.postalCode !== undefined ? p.postalCode : p.pinCode;
  const hasExpectedRevision = typeof p.expectedRevision === 'number' && Number.isInteger(p.expectedRevision);
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      if (hasExpectedRevision) {
        const current = unwrapRows(await runner.query('SELECT revision FROM public.branches WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE', [branchId]));
        if (current.length === 0) throw new BranchNotFoundException(branchId);
        if (Number(current[0]?.revision ?? 0) !== p.expectedRevision) {
          throw new SuperadminBranchesOverviewException('BRANCHES.BRANCH.REVISION_MISMATCH', `Branch ${branchId} was modified by another request. Reload and retry.`, HttpStatus.CONFLICT);
        }
      }
      const rows = unwrapRows(
        await runner.query(
          `UPDATE public.branches
           SET name = COALESCE($2, name), city = COALESCE($3, city), state = COALESCE($4, state),
               address = CASE WHEN $14::boolean THEN $5 ELSE address END,
               capacity = COALESCE($6, capacity), working_hours = COALESCE($7, working_hours), weekly_holidays = COALESCE($8, weekly_holidays),
               allowed_modules = COALESCE($9::jsonb, allowed_modules),
               postal_code = CASE WHEN $15::boolean THEN $10 ELSE postal_code END,
               phone = CASE WHEN $16::boolean THEN $11 ELSE phone END,
               email = CASE WHEN $17::boolean THEN $12 ELSE email END,
               shifts_count = COALESCE($13, shifts_count),
               revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING ${BRANCH_RETURNING_COLS}`,
          [
            branchId, p.name ?? null, p.city ?? null, p.state ?? null, p.address ?? null,
            p.capacity ?? null, p.workingHours ?? null, p.weeklyHolidays ?? null, modulesJson,
            postalVal ?? null, p.phone ?? null, p.email ?? null, p.shifts ?? null,
            hasAddress, hasPostalCode, hasPhone, hasEmail,
          ],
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

export async function execUpdateBranchStatus(ds: DataSource, actorId: string, branchId: string, status: BranchOperatingStatus, reason?: string, expectedRevision?: number, quotaPolicy?: CoreQuotaPolicyService): Promise<BranchOverviewDomainRecord> {
  const eventType = status === 'closed' ? SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_CLOSED : SUPERADMIN_BRANCHES_OVERVIEW_EVENTS.BRANCH_STATUS_CHANGED;
  const hasExpectedRevision = typeof expectedRevision === 'number' && Number.isInteger(expectedRevision);
  try {
    return await runWithOptionalTransaction(ds, async (runner) => {
      const locked = unwrapRows(await runner.query('SELECT library_id::text AS library_id, status, revision FROM public.branches WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE', [branchId]));
      if (locked.length === 0) throw new BranchNotFoundException(branchId);
      if (hasExpectedRevision && Number(locked[0]?.revision ?? 0) !== expectedRevision) throw new SuperadminBranchesOverviewException('BRANCHES.BRANCH.REVISION_MISMATCH', `Branch ${branchId} was modified by another request. Reload and retry.`, HttpStatus.CONFLICT);
      const prevStatus = String(locked[0]?.status ?? '').trim().toLowerCase();
      if (status === 'closed' && prevStatus === 'closed') throw new SuperadminBranchesOverviewException('BRANCHES.BRANCH.ALREADY_CLOSED', `Branch ${branchId} is already closed.`, HttpStatus.CONFLICT);
      const lockedLibId = String(locked[0]?.library_id ?? '');
      if (prevStatus === 'closed' && status !== 'closed' && quotaPolicy) {
        await quotaPolicy.assertCanCreate({ executor: runner, libraryId: lockedLibId, resource: 'BRANCHES', delta: 1, enforceBlock: true });
      }
      if (status === 'closed') {
        const realDuesMinor = await readBranchDuesMinor(runner, branchId, lockedLibId);
        if (realDuesMinor > 0n) throw new BranchCloseSafetyException(branchId, 0, realDuesMinor.toString());
      }
      const rows = unwrapRows(await runner.query(
        `UPDATE public.branches SET status = $2, closure_notes = COALESCE($3, closure_notes), closed_at = CASE WHEN $2 = 'closed' THEN CURRENT_TIMESTAMP ELSE NULL END, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND library_id = $4::uuid AND deleted_at IS NULL RETURNING ${BRANCH_RETURNING_COLS}`,
        [branchId, status, reason ?? null, lockedLibId],
      ));
      if (rows.length === 0) throw new BranchNotFoundException(branchId);
      const mapped = mapBranchRow(rows[0]);
      await persistBranchAuditAndOutbox(runner, { actorId, action: status.toUpperCase(), branchId: mapped.id, libraryId: mapped.libraryId, eventType, payload: { branchCode: mapped.code, branchName: mapped.name, ...(reason ? { reason } : {}), details: `Branch status changed to ${status}` } });
      return mapped;
    });
  } catch (error: unknown) { throw mapBranchDbError(error, 'Failed to update branch status in PostgreSQL.'); }
}
