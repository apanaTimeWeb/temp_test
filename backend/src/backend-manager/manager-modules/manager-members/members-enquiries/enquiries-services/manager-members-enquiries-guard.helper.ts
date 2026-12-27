// RESPONSIBILITY: Pure validation, branch-scope, status/date/text guards, and error wrapper for enquiries.
// FLOW: ManagerMembersEnquiriesService -> manager-members-enquiries-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_MEMBERS_ENQUIRY_STATUSES,
  type ManagerEnquiryStatusValue,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  ManagerMembersEnquiriesConflictException,
  ManagerMembersEnquiriesDatabaseUnavailableException,
  ManagerMembersEnquiriesForbiddenException,
  ManagerMembersEnquiriesTransactionFailedException,
  ManagerMembersEnquiriesValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerEnquiryActorContext } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUS_SET = new Set<string>(MANAGER_MEMBERS_ENQUIRY_STATUSES);

export function assertEnqUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerMembersEnquiriesValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertEnqDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerMembersEnquiriesDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedEnqBranch(requestedBranchId: string | undefined, actor: ManagerEnquiryActorContext): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertEnqUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertEnqUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function normalizeEnqStatus(raw: string | undefined): ManagerEnquiryStatusValue | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerMembersEnquiriesValidationException(`Invalid enquiry status: ${clean}`);
  }
  return clean as ManagerEnquiryStatusValue;
}

export function assertValidEnqDate(raw: string, field: string): string {
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) throw new ManagerMembersEnquiriesValidationException(`Invalid ${field} date format`);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerMembersEnquiriesValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function sanitizeEnqText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveEnqRequestId(actor: ManagerEnquiryActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export async function runEnqOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgErrorCode(err);
    if (pgCode === '23505') {
      throw new ManagerMembersEnquiriesConflictException('Duplicate enquiry record');
    }
    if (pgCode === '22P02') {
      throw new ManagerMembersEnquiriesValidationException('Invalid identifier or value');
    }
    throw new ManagerMembersEnquiriesTransactionFailedException();
  }
}
