// RESPONSIBILITY: Pure validation, branch-scope, sanitize, and PG error mapper for settings-branch-info.
// FLOW: service | repository -> manager-settings-branch-info-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  ManagerSettingsBranchInfoConflictException,
  ManagerSettingsBranchInfoDatabaseUnavailableException,
  ManagerSettingsBranchInfoForbiddenException,
  ManagerSettingsBranchInfoNotFoundException,
  ManagerSettingsBranchInfoTransactionFailedException,
  ManagerSettingsBranchInfoValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ManagerBranchInfoActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertBranchUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerSettingsBranchInfoValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function toBranchUuidOrNull(val: string | undefined): string | null {
  const trimmed = val?.trim().toLowerCase();
  return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
}

export function assertBranchDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerSettingsBranchInfoDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedBranchInfoId(
  requestedBranchId: string | undefined,
  actor: ManagerBranchInfoActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertBranchUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertBranchUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerSettingsBranchInfoForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function sanitizeBranchText(raw: string | undefined, maxLen: number): string | null {
  if (!raw) return null;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : null;
}

export function sanitizeWifiSecret(raw: string | undefined, maxLen: number): string | null {
  if (!raw) return null;
  const clean = raw.replaceAll(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : null;
}

export function resolveBranchRequestId(actor: ManagerBranchInfoActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function assertBranchInfoBelongsToLibrary(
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
    throw new ManagerSettingsBranchInfoNotFoundException('Branch not found in library');
  }
}

export async function runBranchInfoOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } } | null)?.driverError?.code
      ?? (err as { code?: string } | null)?.code;
    if (code === '23505') throw new ManagerSettingsBranchInfoConflictException('Branch settings conflict');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerSettingsBranchInfoValidationException('Invalid branch settings input');
    }
    throw new ManagerSettingsBranchInfoTransactionFailedException();
  }
}
