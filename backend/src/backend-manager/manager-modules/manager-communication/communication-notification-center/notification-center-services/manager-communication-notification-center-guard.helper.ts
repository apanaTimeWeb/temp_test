// RESPONSIBILITY: Pure validation, UUID, branch-scope, and error-envelope helpers for notification center service.
// FLOW: ManagerCommunicationNotificationCenterService -> manager-communication-notification-center-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  ManagerCommunicationNotificationConflictException,
  ManagerCommunicationNotificationDatabaseUnavailableException,
  ManagerCommunicationNotificationForbiddenException,
  ManagerCommunicationNotificationTransactionFailedException,
  ManagerCommunicationNotificationUnauthorizedException,
  ManagerCommunicationNotificationValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerNotificationActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertNotificationActorUuid(val: string | undefined): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerCommunicationNotificationUnauthorizedException('Authenticated actor UUID is required');
  }
  return trimmed;
}

export function assertNotificationUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerCommunicationNotificationValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertNotificationDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerCommunicationNotificationDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedNotificationBranch(
  requestedBranchId: string | undefined,
  actor: ManagerNotificationActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertNotificationUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertNotificationUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;

  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerCommunicationNotificationForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function assertNonBlankText(value: string, field: string, maxLen: number): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new ManagerCommunicationNotificationValidationException(`${field} is required`);
  }
  if (trimmed.length > maxLen) {
    throw new ManagerCommunicationNotificationValidationException(`${field} exceeds max length of ${maxLen}`);
  }
  return trimmed;
}

export function resolveRequestId(actor: ManagerNotificationActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof e.code === 'string') return e.code;
  if (typeof e.driverError?.code === 'string') return e.driverError.code;
  return undefined;
}

export async function runNotificationOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgCode(err);
    if (pgCode === '23505') {
      throw new ManagerCommunicationNotificationConflictException('Duplicate notification record');
    }
    if (pgCode === '22P02' || pgCode === '22001' || pgCode === '23503') {
      throw new ManagerCommunicationNotificationValidationException('Invalid notification payload reference or format');
    }
    throw new ManagerCommunicationNotificationTransactionFailedException();
  }
}
