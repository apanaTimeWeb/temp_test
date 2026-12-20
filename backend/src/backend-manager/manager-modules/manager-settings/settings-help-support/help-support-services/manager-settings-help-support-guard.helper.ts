// RESPONSIBILITY: Pure validation, enum normalization, branch-scope, sanitize, and PG error mapper for help & support.
// FLOW: service | repository -> manager-settings-help-support-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_SUPPORT_TICKET_PRIORITIES,
  MANAGER_SUPPORT_TICKET_STATUSES,
  type ManagerSupportTicketPriority,
  type ManagerSupportTicketStatus,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import {
  ManagerSettingsHelpSupportConflictException,
  ManagerSettingsHelpSupportDatabaseUnavailableException,
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportTransactionFailedException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS_SET = new Set<string>(MANAGER_SUPPORT_TICKET_STATUSES);
const PRIORITY_SET = new Set<string>(MANAGER_SUPPORT_TICKET_PRIORITIES);

export function assertSupportUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerSettingsHelpSupportValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function toSupportUuidOrNull(val: string | undefined): string | null {
  const trimmed = val?.trim().toLowerCase();
  return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
}

export function assertSupportDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerSettingsHelpSupportDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedSupportBranch(
  requestedBranchId: string | undefined,
  actor: ManagerHelpSupportActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertSupportUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertSupportUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function normalizeTicketStatus(raw: string | undefined): ManagerSupportTicketStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerSettingsHelpSupportValidationException(`Invalid ticket status: ${clean}`);
  }
  return clean as ManagerSupportTicketStatus;
}

export function normalizeTicketPriority(raw: string | undefined): ManagerSupportTicketPriority {
  const clean = raw?.trim().toUpperCase() || 'MEDIUM';
  if (!PRIORITY_SET.has(clean)) {
    throw new ManagerSettingsHelpSupportValidationException(`Invalid ticket priority: ${clean}`);
  }
  return clean as ManagerSupportTicketPriority;
}

export function sanitizeSupportText(raw: string | undefined, maxLen: number): string {
  if (!raw) return '';
  return raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
}

export function resolveSupportRequestId(actor: ManagerHelpSupportActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function assertSupportBranchBelongsToLibrary(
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
    throw new ManagerSettingsHelpSupportNotFoundException('Branch not found in library');
  }
}

export async function runSupportOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } } | null)?.driverError?.code
      ?? (err as { code?: string } | null)?.code;
    if (code === '23505') throw new ManagerSettingsHelpSupportConflictException('Support ticket conflict');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerSettingsHelpSupportValidationException('Invalid support ticket input');
    }
    throw new ManagerSettingsHelpSupportTransactionFailedException();
  }
}
