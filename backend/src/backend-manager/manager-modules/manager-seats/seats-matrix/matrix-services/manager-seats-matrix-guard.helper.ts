// RESPONSIBILITY: Pure validation, branch-scope, sanitize, and PG error mapping helper for seats-matrix.
// FLOW: service | repositories -> manager-seats-matrix-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixDatabaseUnavailableException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixTransactionFailedException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ManagerSeatsMatrixActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertMatUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerSeatsMatrixValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function toMatUuidOrNull(val: string | undefined): string | null {
  const trimmed = val?.trim().toLowerCase();
  return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
}

export function assertMatDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerSeatsMatrixDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedMatBranch(
  requestedBranchId: string | undefined,
  actor: ManagerSeatsMatrixActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertMatUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertMatUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerSeatsMatrixForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function sanitizeMatText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveMatRequestId(actor: ManagerSeatsMatrixActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function assertBranchBelongsToLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<void> {
  const rows = (await manager.query(
    `SELECT id FROM public.branches
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  if (!rows[0]) {
    throw new ManagerSeatsMatrixNotFoundException('Branch not found in library');
  }
}

export async function runMatOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } } | null)?.driverError?.code
      ?? (err as { code?: string } | null)?.code;
    if (code === '23505') throw new ManagerSeatsMatrixConflictException('Duplicate seat record conflict');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerSeatsMatrixValidationException('Invalid seat matrix input');
    }
    throw new ManagerSeatsMatrixTransactionFailedException();
  }
}
