// RESPONSIBILITY: Typed API client methods for Superadmin Branch Management wired to backend /api/v1/superadmin/branches.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import type { SuperadminBranchRecord, SuperadminBranchAuditLog } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { SUPERADMIN_BRANCHES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/config/superadmin_branches_overview.url_config';

export async function fetchSuperadminBranchesApi(): Promise<ApiResponse<SuperadminBranchRecord[]>> {
  return apiFetch<SuperadminBranchRecord[]>(SUPERADMIN_BRANCHES_OVERVIEW_API.list, { method: 'GET' });
}

export async function createSuperadminBranchApi(
  payload: Omit<SuperadminBranchRecord, 'id' | 'createdAt'>,
  idempotencyKey = createIdempotencyKey(),
): Promise<ApiResponse<SuperadminBranchRecord>> {
  return apiFetch<SuperadminBranchRecord>(SUPERADMIN_BRANCHES_OVERVIEW_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function updateSuperadminBranchStatusApi(
  branchId: string,
  status: SuperadminBranchRecord['status'],
  reason?: string,
  idempotencyKey = createIdempotencyKey(),
): Promise<ApiResponse<{ branchId: string; status: string; reason?: string }>> {
  return apiFetch<{ branchId: string; status: string; reason?: string }>(SUPERADMIN_BRANCHES_OVERVIEW_API.close, {
    method: 'POST',
    body: JSON.stringify({ branchId, status, reason }),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function transferSuperadminBranchManagerApi(
  branchId: string,
  managerName: string,
  managerEmail: string,
  idempotencyKey = createIdempotencyKey(),
): Promise<ApiResponse<SuperadminBranchAuditLog>> {
  return apiFetch<SuperadminBranchAuditLog>(SUPERADMIN_BRANCHES_OVERVIEW_API.transferManager, {
    method: 'POST',
    body: JSON.stringify({ branchId, managerName, managerEmail }),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}
