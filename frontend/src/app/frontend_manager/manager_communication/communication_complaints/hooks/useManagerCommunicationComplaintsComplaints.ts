'use client';
// DATA FLOW: Session scope -> TanStack Query v5 complaints & members -> communication_complaints.api -> backend.
// RESPONSIBILITY: Tenant/branch/user-scoped queries and idempotent mutations with safe localized error mapping.

import { createManagerComplaint, fetchManagerComplaintMembers, fetchManagerCommunicationComplaints, updateManagerComplaintStatus } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { MANAGER_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.query_keys';
import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import type { ComplaintMemberOption, CreateManagerComplaintPayload, ManagerCommunicationComplaintsErrorKey, ManagerCommunicationComplaintsTenantScope, ResolveManagerComplaintPayload } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { ComplaintsRequestError, resolveComplaintsErrorKey } from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsErrorHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';

export type { ComplaintMemberOption };

function useResolvedComplaintsScope(scope: ManagerCommunicationComplaintsTenantScope = {}) {
  const user = getCurrentUser('manager');
  return useMemo<ManagerCommunicationComplaintsTenantScope>(
    () => ({
      tenantId: scope.tenantId ?? user?.tenantId ?? user?.libraryId ?? null,
      branchId: scope.branchId ?? user?.branchId ?? null,
      userId: scope.userId ?? user?.id ?? null,
    }),
    [scope.tenantId, scope.branchId, scope.userId, user?.tenantId, user?.libraryId, user?.branchId, user?.id],
  );
}

export function useManagerCommunicationComplaints(scopeOrLibraryId?: string | ManagerCommunicationComplaintsTenantScope) {
  const normalized: ManagerCommunicationComplaintsTenantScope = typeof scopeOrLibraryId === 'string' ? { tenantId: scopeOrLibraryId } : scopeOrLibraryId ?? {};
  const tenantScope = useResolvedComplaintsScope(normalized);

  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.list(tenantScope),
    staleTime: 30_000,
    queryFn: () => fetchManagerCommunicationComplaints(tenantScope.branchId ?? undefined),
  });

  const errorKey: ManagerCommunicationComplaintsErrorKey | null = query.isError
    ? resolveComplaintsErrorKey(
        query.error instanceof ComplaintsRequestError ? query.error.statusCode : undefined,
        'LOAD_FAILED',
        query.error instanceof ComplaintsRequestError ? query.error.errorCode : undefined,
      )
    : null;

  return { ...query, tenantScope, errorKey, complaints: query.data ?? [] };
}

export function useManagerComplaintStatusMutation(scope: ManagerCommunicationComplaintsTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_complaints.errors');
  const queryClient = useQueryClient();
  const tenantScope = useResolvedComplaintsScope(scope);
  const statusKeyRef = useRef<{ sig: string; key: string } | null>(null);

  return useMutation({
    mutationFn: (params: { complaintId: string } & ResolveManagerComplaintPayload) => {
      const sig = `${params.complaintId}|${params.status}|${params.resolvedNote ?? ''}|${params.escalateToHq ? '1' : '0'}|${params.expectedRevision ?? ''}|${params.notifyStudent ? '1' : '0'}`;
      if (!statusKeyRef.current || statusKeyRef.current.sig !== sig) statusKeyRef.current = { sig, key: createIdempotencyKey() };
      return updateManagerComplaintStatus(
        params.complaintId,
        { status: params.status, resolvedNote: params.resolvedNote, escalateToHq: params.escalateToHq, expectedRevision: params.expectedRevision, notifyStudent: params.notifyStudent },
        statusKeyRef.current.key,
      );
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const status = err instanceof ComplaintsRequestError ? err.statusCode : undefined;
      const code = err instanceof ComplaintsRequestError ? err.errorCode : undefined;
      toast.error(tErrors(resolveComplaintsErrorKey(status, 'UPDATE_FAILED', code)), { id: 'manager-complaints-status-error' });
    },
  });
}

export function useManagerCreateComplaintMutation(scope: ManagerCommunicationComplaintsTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_complaints.errors');
  const queryClient = useQueryClient();
  const tenantScope = useResolvedComplaintsScope(scope);
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);

  return useMutation({
    mutationFn: (body: CreateManagerComplaintPayload) => {
      const payload = { ...body, branchId: body.branchId ?? tenantScope.branchId ?? undefined };
      const sig = JSON.stringify(payload);
      if (!createKeyRef.current || createKeyRef.current.sig !== sig) {
        createKeyRef.current = { sig, key: createIdempotencyKey() };
      }
      return createManagerComplaint(payload, createKeyRef.current.key);
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const status = err instanceof ComplaintsRequestError ? err.statusCode : undefined;
      const code = err instanceof ComplaintsRequestError ? err.errorCode : undefined;
      toast.error(tErrors(resolveComplaintsErrorKey(status, 'CREATE_FAILED', code)), { id: 'manager-complaints-create-error' });
    },
  });
}

export function useManagerComplaintMembersOptions(isOpen: boolean, scopeOrLibraryId?: string | ManagerCommunicationComplaintsTenantScope) {
  const normalized: ManagerCommunicationComplaintsTenantScope = typeof scopeOrLibraryId === 'string' ? { tenantId: scopeOrLibraryId } : scopeOrLibraryId ?? {};
  const tenantScope = useResolvedComplaintsScope(normalized);

  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.members(tenantScope),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async (): Promise<ComplaintMemberOption[]> => {
      const res = await fetchManagerComplaintMembers(tenantScope.branchId ?? undefined);
      if (!res.success || !res.data) {
        throw new ComplaintsRequestError(
          res.success ? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY : res.statusCode,
          res.success ? 'INVALID_RESPONSE_SCHEMA' : res.errorCode || 'MEMBERS_LOAD_FAILED',
        );
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : undefined,
          name: String(r.name ?? ''),
          seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
          shift: typeof r.shiftName === 'string' ? r.shiftName : typeof r.shift === 'string' ? r.shift : undefined,
          status: String(r.status ?? ''),
          phone: typeof r.phone === 'string' ? r.phone : undefined,
        };
      });
    },
  });

  return { options: query.data ?? [], isError: query.isError, isPending: query.isPending, refetch: query.refetch };
}
