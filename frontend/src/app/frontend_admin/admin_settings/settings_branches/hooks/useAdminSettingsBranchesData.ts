'use client';

import { createAdminSettingsBranchEnvelope, fetchAdminSettingsBranchesEnvelope, fetchAdminSettingsBranchQuotaEnvelope, upsertAdminSettingsBranchEnvelope } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import { ADMIN_SETTINGS_BRANCHES_QUERY_KEYS, buildSettingsBranchesScopeKey } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.query_keys';
import type { AdminBranchCreateFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesCreateModal';
import type { AdminBranchEditFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesEditModal';
import type { AdminSettingsBranchQuota, AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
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
    lockerCapacity: Number(r.lockerCapacity ?? 0),
    ...(r.activeLockerCount !== undefined && r.activeLockerCount !== null ? { activeLockerCount: Number(r.activeLockerCount) } : {}),
    status: String(r.status ?? 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active',
  };
}

export function useAdminSettingsBranchesData() {
  const t = useTranslations('ADMIN_BRANCHES');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<FingerprintedKey>(null);
  const saveKeyRef = useRef<FingerprintedKey>(null);
  const toggleKeyRef = useRef<FingerprintedKey>(null);
  const [serverValidationErrors, setServerValidationErrors] = useState<ReadonlyArray<{ field: string; message: string }>>([]);
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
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

  const quotaQuery = useQuery({
    queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.quota(scope),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
    queryFn: async (): Promise<AdminSettingsBranchQuota | null> => {
      if (typeof fetchAdminSettingsBranchQuotaEnvelope !== 'function') return null;
      const res = await fetchAdminSettingsBranchQuotaEnvelope();
      if (!res || !res.success || !res.data || typeof res.data !== 'object') return null;
      const d = res.data as Record<string, unknown>;
      return {
        used: Number(d.used ?? 0),
        limit: d.limit === null || d.limit === undefined ? null : Number(d.limit),
        remaining: d.remaining === null || d.remaining === undefined ? null : Number(d.remaining),
        isUnlimited: Boolean(d.isUnlimited),
        isExceeded: Boolean(d.isExceeded),
        subscriptionStatus: String(d.subscriptionStatus ?? 'ACTIVE'),
        planName: typeof d.planName === 'string' && d.planName.trim() ? d.planName.trim() : null,
      };
    },
  });

  const branches = branchesQuery.data ?? [];
  const quota = quotaQuery.data ?? null;
  const invalidateLists = async () => {
    await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists() });
    await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.quotas() });
  };

  const createMutation = useMutation({
    mutationFn: async (vars: { dtoPayload: Record<string, unknown>; idempotencyKey: string }) => {
      const res = await createAdminSettingsBranchEnvelope(vars.dtoPayload, vars.idempotencyKey);
      if (!res.success) throw toApiError(res, 'Failed to create branch');
      return res.data;
    },
    onSuccess: async () => { createKeyRef.current = null; await invalidateLists(); await refreshBranches?.(); },
  });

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
  const isCreating = createMutation.isPending;

  const createBranch = async (values: AdminBranchCreateFormValues, onDone: () => void) => {
    if (isCreating) return;
    const dtoPayload: Record<string, unknown> = {
      name: values.name.trim(),
      city: values.city.trim(),
      totalCapacity: Math.max(0, Math.round(Number(values.totalCapacity) || 0)),
      lockerCapacity: Math.max(0, Math.round(Number(values.lockerCapacity) || 0)),
      status: values.status === 'Inactive' ? 'INACTIVE' : 'ACTIVE',
      ...(values.code.trim() ? { code: values.code.trim().toUpperCase() } : {}),
      ...(values.manager.trim() ? { managerName: values.manager.trim() } : {}),
      ...(values.timing.trim() ? { timingLabel: values.timing.trim() } : {}),
      ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
      ...(values.email.trim() ? { email: values.email.trim().toLowerCase() } : {}),
      ...((values.address ?? '').trim() ? { address: (values.address ?? '').trim() } : {}),
    };
    const idempotencyKey = resolveIdempotencyKey(createKeyRef, JSON.stringify({ op: 'CREATE', dtoPayload }));
    try {
      setServerValidationErrors([]);
      await createMutation.mutateAsync({ dtoPayload, idempotencyKey });
      toast.success(
        typeof t.has === 'function' && t.has('TOAST_BRANCH_CREATED')
          ? t('TOAST_BRANCH_CREATED', { name: values.name.trim() })
          : `${values.name.trim()} created successfully.`,
        { id: 'admin-branch-create-success' },
      );
      onDone();
    } catch (err) {
      if (err instanceof ApiResponseError && Array.isArray(err.validationErrors)) {
        setServerValidationErrors(err.validationErrors);
      }
      toast.error(fmtErr(err, 'TOAST_CREATE_ERROR'), { id: 'admin-branch-create-error' });
    }
  };

  const saveBranchEdit = async (branchId: string, values: AdminBranchEditFormValues, onDone: () => void) => {
    if (isUpdating) return;
    const cleanPhone = values.phone.trim();
    const cleanEmail = values.email.trim().toLowerCase();
    const cleanAddress = (values.address ?? '').trim();
    const dtoPayload = {
      managerName: values.manager.trim(), timingLabel: values.timing.trim(),
      totalCapacity: Math.max(0, Math.round(Number(values.totalCapacity) || 0)),
      lockerCapacity: Math.max(0, Math.round(Number(values.lockerCapacity) || 0)),
      status: values.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
    };
    const idempotencyKey = resolveIdempotencyKey(saveKeyRef, JSON.stringify({ op: 'SAVE', branchId, dtoPayload }));
    try {
      setServerValidationErrors([]);
      setServerErrorMessage(null);
      await saveMutation.mutateAsync({ branchId, dtoPayload, idempotencyKey });
      toast.success(t('TOAST_BRANCH_UPDATED', { name: values.name }), { id: `admin-branch-save-${branchId}` });
      onDone();
    } catch (err) {
      if (err instanceof ApiResponseError && Array.isArray(err.validationErrors)) {
        setServerValidationErrors(err.validationErrors);
      }
      const message = fmtErr(err, 'TOAST_SAVE_ERROR');
      setServerErrorMessage(message);
      toast.error(message, { id: 'admin-branch-save-error' });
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
    branches, quota, isQuotaLoading: quotaQuery.isLoading, isLoading: branchesQuery.isLoading, isError: branchesQuery.isError,
    error: branchesQuery.error, errorMessage: branchesQuery.isError ? fmtErr(branchesQuery.error, 'ROUTE_ERROR_TITLE') : '',
    refetch: branchesQuery.refetch, isUpdating, isCreating, createBranch, saveBranchEdit, toggleBranchStatus,
    serverValidationErrors,
    serverErrorMessage,
    clearServerValidationErrors: () => { setServerValidationErrors([]); setServerErrorMessage(null); },
  };
}
