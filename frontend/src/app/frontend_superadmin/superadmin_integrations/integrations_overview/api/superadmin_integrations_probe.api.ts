// api/superadmin_integrations_probe.api.ts
// Feature-scoped API client for integrations library lookup & API guard policy probe (Rule 75 <= 200L).
import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  ApiGuardSimulationResultSchema,
  IntegrationsLibraryOptionSchema,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';
import {
  buildIntegrationsInvalidResponse,
  extractIntegrationsArray,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';

export interface IntegrationsLibraryOption {
  id: string;
  name: string;
  code: string;
}

export interface ApiGuardSimulationResult {
  status: number;
  allowed: boolean;
  latencyMs: number;
  curlCommand: string;
  requestHeaders: Record<string, string>;
  responsePayload: Record<string, unknown>;
}

export async function fetchIntegrationsLibraries(): Promise<ApiResponse<IntegrationsLibraryOption[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.libraries, { method: 'GET' });
  if (!res.success) return res as ApiResponse<IntegrationsLibraryOption[]>;
  const items = extractIntegrationsArray(res);
  if (!items) return buildIntegrationsInvalidResponse(res.requestId, 'Invalid libraries response', StatusCodes.BAD_GATEWAY);
  const normalized = items
    .map((raw) => {
      const rec = (raw ?? {}) as Record<string, unknown>;
      const id = String(rec.id ?? '').trim();
      const name = String(rec.name ?? '').trim();
      return id && name ? { id, name, code: String(rec.code ?? '') } : null;
    })
    .filter((x): x is IntegrationsLibraryOption => x !== null);
  const parsed = IntegrationsLibraryOptionSchema.array().safeParse(normalized);
  return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? parsed.data : normalized };
}

export async function runApiGuardProbe(
  payload: {
    libraryId?: string;
    tenantName?: string;
    endpoint: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    scenario: 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
  },
  idempotencyKey: string,
): Promise<ApiResponse<ApiGuardSimulationResult>> {
  const res = await apiFetch<ApiGuardSimulationResult>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiGuardProbe, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    idempotencyKey,
  });
  if (res.success && res.data) {
    const parsed = ApiGuardSimulationResultSchema.safeParse(res.data);
    if (parsed.success) return { ...res, data: parsed.data };
  }
  return res;
}
