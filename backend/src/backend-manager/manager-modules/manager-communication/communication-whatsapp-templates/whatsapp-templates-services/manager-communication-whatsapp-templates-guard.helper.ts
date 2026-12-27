// RESPONSIBILITY: Pure validation, UUID, branch-scope, text-bounds, and error-envelope helpers for WhatsApp templates.
// FLOW: ManagerCommunicationWhatsappTemplatesService -> manager-communication-whatsapp-templates-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  ManagerCommunicationWhatsappTemplatesConflictException,
  ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException,
  ManagerCommunicationWhatsappTemplatesForbiddenException,
  ManagerCommunicationWhatsappTemplatesTransactionFailedException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerWhatsappTemplatesActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE_RE = /^[6-9]\d{9}$/;

export function assertTplUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerCommunicationWhatsappTemplatesValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertTplDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedTplBranch(
  requestedBranchId: string | undefined,
  actor: ManagerWhatsappTemplatesActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertTplUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertTplUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerCommunicationWhatsappTemplatesForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function assertNonBlankTplText(value: string, field: string, maxLen: number): string {
  const trimmed = value?.trim();
  if (!trimmed) throw new ManagerCommunicationWhatsappTemplatesValidationException(`${field} is required`);
  if (trimmed.length > maxLen) {
    throw new ManagerCommunicationWhatsappTemplatesValidationException(`${field} exceeds max length of ${maxLen}`);
  }
  return trimmed;
}

export function sanitizeOptionalTplText(value: string | undefined, maxLen: number): string | undefined {
  if (!value) return undefined;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function assertValidIndianPhone(raw: string): string {
  const trimmed = raw?.trim();
  if (!trimmed || !PHONE_RE.test(trimmed)) {
    throw new ManagerCommunicationWhatsappTemplatesValidationException('Valid 10-digit Indian mobile number is required');
  }
  return trimmed;
}

export function resolveTplRequestId(actor: ManagerWhatsappTemplatesActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof e.code === 'string') return e.code;
  if (typeof e.driverError?.code === 'string') return e.driverError.code;
  return undefined;
}

export async function runTplOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgCode(err);
    if (pgCode === '23505') {
      throw new ManagerCommunicationWhatsappTemplatesConflictException('Duplicate WhatsApp template record');
    }
    if (pgCode === '22P02' || pgCode === '22001' || pgCode === '23503') {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('Invalid WhatsApp template payload reference or format');
    }
    throw new ManagerCommunicationWhatsappTemplatesTransactionFailedException();
  }
}
