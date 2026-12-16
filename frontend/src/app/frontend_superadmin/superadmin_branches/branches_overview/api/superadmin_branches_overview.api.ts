// RESPONSIBILITY: Typed API client methods for Superadmin Branch Management wired to backend /api/v1/superadmin/branches.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import type { SuperadminBranchRecord, SuperadminBranchAuditLog } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { SUPERADMIN_BRANCHES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/config/superadmin_branches_overview.url_config';

export async function fetchSuperadminBranchesApi(): Promise<ApiResponse<SuperadminBranchRecord[]>> {
  return apiFetch<SuperadminBranchRecord[]>(`${SUPERADMIN_BRANCHES_OVERVIEW_API.list}?limit=100`, { method: 'GET' });
}

export async function fetchSuperadminBranchAuditLogsApi(branchId: string): Promise<ApiResponse<SuperadminBranchAuditLog[]>> {
  return apiFetch<SuperadminBranchAuditLog[]>(SUPERADMIN_BRANCHES_OVERVIEW_API.auditLogs(branchId), { method: 'GET' });
}

export async function fetchSuperadminBranchesLibrariesApi(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_BRANCHES_OVERVIEW_API.libraries, { method: 'GET' });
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

export async function updateSuperadminBranchApi(
  branchId: string,
  payload: Partial<
    Pick<
      SuperadminBranchRecord,
      'name' | 'city' | 'state' | 'address' | 'pinCode' | 'phone' | 'email' | 'capacity' | 'workingHours' | 'weeklyHolidays' | 'allowedModules'
    >
  >,
  idempotencyKey = createIdempotencyKey(),
): Promise<ApiResponse<SuperadminBranchRecord>> {
  return apiFetch<SuperadminBranchRecord>(SUPERADMIN_BRANCHES_OVERVIEW_API.update(branchId), {
    method: 'PATCH',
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
  extra?: { outstandingBooks?: number; memberDuesMinor?: number },
): Promise<ApiResponse<{ branchId: string; status: string; reason?: string }>> {
  const closureNotes = reason && reason.trim().length >= 5 ? reason.trim() : `Status changed to ${status}`;
  if (status === 'closed') {
    return apiFetch<{ branchId: string; status: string; reason?: string }>(SUPERADMIN_BRANCHES_OVERVIEW_API.close, {
      method: 'POST',
      body: JSON.stringify({
        branchId,
        outstandingBooks: extra?.outstandingBooks ?? 0,
        memberDuesMinor: extra?.memberDuesMinor ?? 0,
        closureNotes,
      }),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    });
  }
  return apiFetch<{ branchId: string; status: string; reason?: string }>(SUPERADMIN_BRANCHES_OVERVIEW_API.updateStatus(branchId), {
    method: 'PATCH',
    body: JSON.stringify({ status, reason: closureNotes }),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function transferSuperadminBranchManagerApi(
  branchId: string,
  managerName: string,
  managerEmail: string,
  idempotencyKey = createIdempotencyKey(),
  extra?: { managerPhone?: string; reason?: string },
): Promise<ApiResponse<SuperadminBranchAuditLog>> {
  return apiFetch<SuperadminBranchAuditLog>(SUPERADMIN_BRANCHES_OVERVIEW_API.transferManager, {
    method: 'POST',
    body: JSON.stringify({
      branchId,
      newManagerName: managerName.trim(),
      newManagerEmail: managerEmail.trim(),
      ...(extra?.managerPhone?.trim() ? { newManagerPhone: extra.managerPhone.trim() } : {}),
      reason: extra?.reason && extra.reason.trim().length >= 5 ? extra.reason.trim() : 'Manager reassigned by SuperAdmin',
    }),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}
