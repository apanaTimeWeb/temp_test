// RESPONSIBILITY: Pure validation, branch scoping, status normalization, formula-safe CSV, and error helpers for WhatsApp logs.
// FLOW: ManagerCommunicationWhatsappLogsService -> manager-communication-whatsapp-logs-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_WHATSAPP_LOG_STATUS_ALIASES,
  type ManagerWhatsappLogStatus,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import {
  ManagerCommunicationWhatsappLogsConflictException,
  ManagerCommunicationWhatsappLogsDatabaseUnavailableException,
  ManagerCommunicationWhatsappLogsForbiddenException,
  ManagerCommunicationWhatsappLogsTransactionFailedException,
  ManagerCommunicationWhatsappLogsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerWhatsappLogsActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]|^[\t\r]/;

export function assertWaUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerCommunicationWhatsappLogsValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertWaDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerCommunicationWhatsappLogsDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedWaBranch(
  requestedBranchId: string | undefined,
  actor: ManagerWhatsappLogsActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertWaUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertWaUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerCommunicationWhatsappLogsForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeWaStatusFilter(raw: string | undefined): ManagerWhatsappLogStatus | undefined {
  const trimmed = raw?.trim().toUpperCase();
  if (!trimmed || trimmed === 'ALL') return undefined;
  const mapped = MANAGER_WHATSAPP_LOG_STATUS_ALIASES[trimmed];
  if (!mapped) {
    throw new ManagerCommunicationWhatsappLogsValidationException(`Invalid WhatsApp log status: ${trimmed}`);
  }
  return mapped;
}

export function sanitizeWaSearch(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, 100);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveWaRequestId(actor: ManagerWhatsappLogsActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof e.code === 'string') return e.code;
  if (typeof e.driverError?.code === 'string') return e.driverError.code;
  return undefined;
}

export async function runWaOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgCode(err);
    if (pgCode === '23505') {
      throw new ManagerCommunicationWhatsappLogsConflictException('Duplicate WhatsApp log record');
    }
    if (pgCode === '22P02' || pgCode === '22001' || pgCode === '23503') {
      throw new ManagerCommunicationWhatsappLogsValidationException('Invalid WhatsApp log payload reference or format');
    }
    throw new ManagerCommunicationWhatsappLogsTransactionFailedException();
  }
}
