'use client';

import { fetchAdminSettingsBranchesEnvelope, upsertAdminSettingsBranchEnvelope } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import { ADMIN_SETTINGS_BRANCHES_QUERY_KEYS, buildSettingsBranchesScopeKey } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.query_keys';
import type { AdminBranchEditFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesEditModal';
import type { AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { resolveAdminSettingsBranchesErrorMessage } from '@/app/frontend_admin/admin_settings/settings_branches/utils/resolveAdminSettingsBranchesErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

function toApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: { field: string; message: string }[] },
  fallback: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: res.validationErrors,
  });
}

function mapBranchRow(r: Record<string, unknown>): AdminSettingsBranchRecord {
  return {
    id: String(r.id ?? ''), name: displayValue(r.name), code: displayValue(r.code),
    manager: displayValue(r.manager ?? r.managerName), phone: displayValue(r.phone), email: displayValue(r.email),
    address: displayValue(r.address), timing: displayValue(r.timing ?? r.timingLabel),
    totalCapacity: Number(r.totalCapacity ?? 0),
    ...(r.activeSeatCount !== undefined && r.activeSeatCount !== null ? { activeSeatCount: Number(r.activeSeatCount) } : {}),
    status: String(r.status ?? 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active',
  };
}

export function useAdminSettingsBranchesData() {
  const t = useTranslations('ADMIN_BRANCHES');
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<FingerprintedKey>(null);
  const toggleKeyRef = useRef<FingerprintedKey>(null);
  const [serverValidationErrors, setServerValidationErrors] = useState<ReadonlyArray<{ field: string; message: string }>>([]);
  const { refreshBranches } = useAdminBranch();
  const currentUser = getCurrentUser?.('admin') ?? null;
  const userRole = typeof currentUser?.role === 'string' && currentUser.role ? currentUser.role : 'admin';
  const libraryId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : (typeof currentUser?.libraryId === 'string' ? currentUser.libraryId : null);
  const userId = typeof currentUser?.id === 'string' ? currentUser.id : (typeof currentUser?.userId === 'string' ? currentUser.userId : null);
  const scope = useMemo(() => ({ role: userRole, libraryId, branchId: 'all', userId }), [userRole, libraryId, userId]);
  const scopeKey = buildSettingsBranchesScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);
  const fmtErr = useCallback((err: unknown, key: string) => resolveAdminSettingsBranchesErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t(key) }), [t]);

  const branchesQuery = useQuery({
    queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.list(scope),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
    queryFn: async (): Promise<AdminSettingsBranchRecord[]> => {
      const res = await fetchAdminSettingsBranchesEnvelope();
      if (!res.success) throw toApiError(res, 'Failed to load branches');
      const rows = Array.isArray(res.data) ? res.data : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items) ? ((res.data as { items: unknown[] }).items) : [];
      return (rows as Record<string, unknown>[]).map(mapBranchRow);
    },
  });

  const branches = branchesQuery.data ?? [];
  const invalidateLists = () => queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists() });

  const saveMutation = useMutation({
    mutationFn: async (vars: { branchId: string; dtoPayload: Record<string, unknown>; idempotencyKey: string }) => {
      const res = await upsertAdminSettingsBranchEnvelope(vars.branchId, vars.dtoPayload, vars.idempotencyKey);
      if (!res.success) throw toApiError(res, 'Failed to update branch settings');
      return res.data;
    },
    onSuccess: async () => { saveKeyRef.current = null; await invalidateLists(); await refreshBranches?.(); },
  });
  const toggleMutation = useMutation({
    mutationFn: async (vars: { branchId: string; status: 'ACTIVE' | 'INACTIVE'; idempotencyKey: string }) => {
      const res = await upsertAdminSettingsBranchEnvelope(vars.branchId, { status: vars.status }, vars.idempotencyKey);
      if (!res.success) throw toApiError(res, 'Failed to update branch status');
      return res.data;
    },
    onSuccess: async () => { toggleKeyRef.current = null; await invalidateLists(); await refreshBranches?.(); },
  });

  const isUpdating = saveMutation.isPending || toggleMutation.isPending;

  const saveBranchEdit = async (branchId: string, values: AdminBranchEditFormValues, onDone: () => void) => {
    if (isUpdating) return;
    const cleanPhone = values.phone.trim();
    const cleanEmail = values.email.trim().toLowerCase();
    const cleanAddress = (values.address ?? '').trim();
    const dtoPayload = {
      managerName: values.manager.trim(), timingLabel: values.timing.trim(),
      totalCapacity: Math.max(0, Math.round(Number(values.totalCapacity) || 0)),
      status: values.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
    };
    const idempotencyKey = resolveIdempotencyKey(saveKeyRef, JSON.stringify({ op: 'SAVE', branchId, dtoPayload }));
    try {
      setServerValidationErrors([]);
      await saveMutation.mutateAsync({ branchId, dtoPayload, idempotencyKey });
      toast.success(t('TOAST_BRANCH_UPDATED', { name: values.name }), { id: `admin-branch-save-${branchId}` });
      onDone();
    } catch (err) {
      if (err instanceof ApiResponseError && Array.isArray(err.validationErrors)) {
        setServerValidationErrors(err.validationErrors);
      }
      toast.error(fmtErr(err, 'TOAST_SAVE_ERROR'), { id: 'admin-branch-save-error' });
    }
  };

  const toggleBranchStatus = async (branchId: string) => {
    if (isUpdating) return;
    const target = branches.find((b) => b.id === branchId);
    if (!target) return;
    const newStatus: 'Active' | 'Inactive' = target.status === 'Active' ? 'Inactive' : 'Active';
    const status = newStatus === 'Active' ? 'ACTIVE' : 'INACTIVE';
    const idempotencyKey = resolveIdempotencyKey(toggleKeyRef, JSON.stringify({ op: 'TOGGLE', branchId, status }));
    try {
      await toggleMutation.mutateAsync({ branchId, status, idempotencyKey });
      toast.success(t(newStatus === 'Inactive' ? 'TOAST_BRANCH_DEACTIVATED' : 'TOAST_BRANCH_ACTIVATED', { name: target.name }), { id: `admin-branch-toggle-${branchId}` });
    } catch (err) {
      toast.error(fmtErr(err, 'TOAST_STATUS_ERROR'), { id: 'admin-branch-status-error' });
    }
  };

  return {
    branches, isLoading: branchesQuery.isLoading, isError: branchesQuery.isError,
    error: branchesQuery.error, errorMessage: branchesQuery.isError ? fmtErr(branchesQuery.error, 'ROUTE_ERROR_TITLE') : '',
    refetch: branchesQuery.refetch, isUpdating, saveBranchEdit, toggleBranchStatus,
    serverValidationErrors, clearServerValidationErrors: () => setServerValidationErrors([]),
  };
}
