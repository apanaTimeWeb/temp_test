// RESPONSIBILITY: Typed live HTTP transport and Zod response validation for superadmin_security/security_threats.
// FLOW: Hook -> superadmin_security_threats.api.ts -> apiFetch -> Zod validation -> backend controller

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  extractSecurityThreatsArray,
  extractSecurityThreatsObject,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/utils/SuperadminSecurityThreatsEnvelope';
import { SUPERADMIN_SECURITY_THREATS_API } from '@/app/frontend_superadmin/superadmin_security/security_threats/config/superadmin_security_threats.url_config';
import {
  SecurityThreatCreateSchema,
  SecurityThreatRecordSchema,
  SecurityThreatsListPayloadSchema,
  type SecurityThreatCreateDto,
  type SecurityThreatRecordDto,
  type SecurityThreatSeverityDto,
  type SecurityThreatStatusDto,
  type SecurityThreatsListPayloadDto,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';

export const SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_THREATS_API,
} as const;

export interface FetchSecurityThreatsQuery {
  page?: number;
  limit?: number;
  severity?: 'ALL' | SecurityThreatSeverityDto;
  status?: 'ALL' | SecurityThreatStatusDto;
  search?: string;
}

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim().length > 0 ? msg : fallbackMessage);
  }
}

export async function fetchSecurityThreats(
  query: FetchSecurityThreatsQuery = {},
): Promise<SecurityThreatsListPayloadDto> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.severity) params.set('severity', query.severity);
  if (query.status) params.set('status', query.status);
  if (query.search && query.search.trim().length > 0) params.set('search', query.search.trim());

  const qs = params.toString();
  const url = qs
    ? `${SUPERADMIN_SECURITY_THREATS_API.LIST}?${qs}`
    : SUPERADMIN_SECURITY_THREATS_API.LIST;

  const response = await apiFetch<unknown>(url);
  assertApiOk(response, 'Failed to load security threats.');

  const obj = extractSecurityThreatsObject(response);
  if (obj && Array.isArray(obj.items)) {
    const parsed = SecurityThreatsListPayloadSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Malformed security threats list payload received from server.');
    }
    return parsed.data;
  }

  const fallbackItems = extractSecurityThreatsArray(response);
  if (!fallbackItems) {
    throw new Error('Unexpected security threats list response format.');
  }

  const parsedItems: SecurityThreatRecordDto[] = [];
  for (const row of fallbackItems) {
    const entry = SecurityThreatRecordSchema.safeParse(row);
    if (!entry.success) {
      throw new Error('Malformed security threat record received from server.');
    }
    parsedItems.push(entry.data);
  }

  return {
    items: parsedItems,
    total: parsedItems.length,
    page: query.page ?? 1,
    limit: query.limit ?? 25,
    totalPages: Math.max(1, Math.ceil(parsedItems.length / (query.limit ?? 25))),
    hasNext: false,
    hasPrev: (query.page ?? 1) > 1,
    counts: {
      total: parsedItems.length,
      openCount: parsedItems.filter((item) => item.status === 'OPEN').length,
      mitigatedCount: parsedItems.filter((item) => item.status === 'MITIGATED').length,
      criticalCount: parsedItems.filter((item) => item.severity === 'HIGH' || item.severity === 'CRITICAL').length,
    },
  };
}

export async function createSecurityThreatRule(
  payload: SecurityThreatCreateDto,
  idempotencyKey = createIdempotencyKey(),
): Promise<SecurityThreatRecordDto> {
  const validated = SecurityThreatCreateSchema.parse(payload);
  const response = await apiFetch<unknown>(SUPERADMIN_SECURITY_THREATS_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validated),
  });
  assertApiOk(response, 'Failed to report security threat.');

  const obj = extractSecurityThreatsObject(response);
  const parsed = SecurityThreatRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected response while creating security threat incident.');
  }
  return parsed.data;
}

export async function mitigateSecurityThreat(
  id: string,
  idempotencyKey = createIdempotencyKey(),
): Promise<SecurityThreatRecordDto> {
  const response = await apiFetch<unknown>(SUPERADMIN_SECURITY_THREATS_API.MITIGATE(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  assertApiOk(response, 'Failed to mitigate security threat.');

  const obj = extractSecurityThreatsObject(response);
  const parsed = SecurityThreatRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected response while mitigating security threat incident.');
  }
  return parsed.data;
}
