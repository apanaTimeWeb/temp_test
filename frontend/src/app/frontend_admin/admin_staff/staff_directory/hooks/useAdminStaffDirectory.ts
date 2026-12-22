'use client';
// DATA FLOW: staff_directory route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.
import {
  type AdminStaffResetPasswordPayload,
  createAdminStaffMember,
  deleteAdminStaffMember,
  fetchAdminStaffDirectory,
  resetAdminStaffPassword,
  updateAdminStaffMember,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import {
  ADMIN_STAFF_DIRECTORY_QUERY_KEYS,
  buildStaffDirectoryScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { ADMIN_STAFF_DIRECTORY_NAVIGATION } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import type { AdminStaffDirectoryCreateManagerFormValues, AdminStaffDirectoryManager, AdminStaffDirectoryTab } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryManagerDetailTab } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import {
  isStaffDirectoryConflictError,
  resolveAdminStaffDirectoryErrorMessage,
} from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

type CreatePayload = { branchId: string; name: string; username: string; email: string; phone: string; password?: string; status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' };
type UpdateVars = { managerId: string; status: AdminStaffDirectoryManager['status']; apiStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; idempotencyKey: string };
type IdempotencySlot = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: IdempotencySlot }, sig: string): string {
  if (ref.current && ref.current.sig === sig) return ref.current.key;
  const next = { sig, key: createIdempotencyKey() };
  ref.current = next;
  return next.key;
}

function hashSecretForFingerprint(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export default function useAdminStaffDirectory() {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const activeTab: AdminStaffDirectoryTab = ADMIN_STAFF_DIRECTORY_NAVIGATION.some((item) => item.id === requestedTab) ? (requestedTab as AdminStaffDirectoryTab) : 'all';
  const setActiveTab = useCallback((tab: AdminStaffDirectoryTab) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set('view', tab);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const [viewingManager, setViewingManager] = useState<AdminStaffDirectoryManager | null>(null);
  const [managerDetailTab, setManagerDetailTab] = useState<AdminStaffDirectoryManagerDetailTab>('overview');
  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUserTenantId ?? null;
  const scope = useMemo(() => ({ role: currentUser?.role ?? 'admin', libraryId, branchId: selectedBranchId ?? 'all', userId: currentUserId }), [currentUser?.role, currentUserId, libraryId, selectedBranchId]);
  const scopeKey = buildStaffDirectoryScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const queryClient = useQueryClient();
  const createKeyRef = useRef<IdempotencySlot>(null);
  const updateKeyRef = useRef<IdempotencySlot>(null);
  const resetPasswordKeyRef = useRef<IdempotencySlot>(null);
  const deleteKeyRef = useRef<IdempotencySlot>(null);
  const fmtErr = useCallback((err: unknown, key: string) => resolveAdminStaffDirectoryErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), quotaExceeded: t('ERROR_QUOTA_LIMIT_EXCEEDED'), subscriptionSuspended: t('ERROR_SUBSCRIPTION_SUSPENDED'), subscriptionExpired: t('ERROR_SUBSCRIPTION_EXPIRED'), generic: t(key) }), [t]);

  const managersQuery = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminStaffDirectory(selectedBranchId),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const rawManagers = useMemo(() => managersQuery.data ?? [], [managersQuery.data]);
  const managers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return rawManagers;
    return rawManagers.filter((m) => Boolean(m.branchId) && m.branchId!.toLowerCase() === selectedBranch.id.toLowerCase());
  }, [rawManagers, isAllBranches, selectedBranch]);

  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
  const createMutation = useMutation({
    mutationFn: (vars: { payload: CreatePayload; idempotencyKey: string }) => createAdminStaffMember(vars.payload, vars.idempotencyKey),
    onSuccess: async () => { createKeyRef.current = null; await invalidateAll(); setActiveTab('all'); },
    onError: (err) => toast.error(fmtErr(err, 'CREATE_ERROR'), { id: 'admin-staff-directory-create-error' }),
  });
  const updateMutation = useMutation({
    mutationFn: (vars: UpdateVars) => updateAdminStaffMember(vars.managerId, { status: vars.apiStatus }, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      updateKeyRef.current = null;
      await invalidateAll();
      if (viewingManager?.id === vars.managerId) setViewingManager((prev) => (prev ? { ...prev, status: vars.status } : null));
      toast.success(t('STATUS_UPDATE_SUCCESS', { status: vars.status === 'Active' ? t('STATUS_ACTIVE') : vars.status === 'Suspended' ? t('STATUS_SUSPENDED') : t('STATUS_DEACTIVATED') }), { id: 'admin-staff-directory-status-updated' });
    },
    onError: (err) => toast.error(fmtErr(err, 'STATUS_UPDATE_ERROR'), { id: 'admin-staff-directory-status-error' }),
  });
  const resetPasswordMutation = useMutation({
    mutationFn: (vars: { managerId: string; payload: AdminStaffResetPasswordPayload; idempotencyKey: string }) => resetAdminStaffPassword(vars.managerId, vars.payload, vars.idempotencyKey),
    onSuccess: async () => { resetPasswordKeyRef.current = null; await invalidateAll(); toast.success(t('RESET_PASSWORD_SUCCESS'), { id: 'admin-staff-directory-password-reset' }); },
    onError: (err) => { resetPasswordKeyRef.current = null; toast.error(fmtErr(err, 'RESET_PASSWORD_ERROR'), { id: 'admin-staff-directory-password-reset-error' }); },
  });
  const deleteMutation = useMutation({
    mutationFn: (vars: { managerId: string; idempotencyKey: string }) => deleteAdminStaffMember(vars.managerId, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      deleteKeyRef.current = null;
      await invalidateAll();
      if (viewingManager?.id === vars.managerId) setViewingManager(null);
      toast.success(t('DELETE_SUCCESS'), { id: 'admin-staff-directory-deleted' });
    },
    onError: (err) => toast.error(fmtErr(err, 'DELETE_ERROR'), { id: 'admin-staff-directory-delete-error' }),
  });

  const handleAddManager = async (values: AdminStaffDirectoryCreateManagerFormValues): Promise<'created' | 'duplicate' | 'blocked'> => {
    if (createMutation.isPending) return 'blocked';
    const targetBranchId = /^[0-9a-f]{8}-/i.test(values.branchId) ? values.branchId : (selectedBranch?.id ?? branches[0]?.id);
    if (!targetBranchId) return 'blocked';
    if (managers.some((m) => m.username.toLowerCase() === values.username.trim().toLowerCase() || m.email.toLowerCase() === values.email.trim().toLowerCase())) return 'duplicate';
    const tempPassword = values.passwordSetup === 'manual' ? (values.manualPassword?.trim() ?? '') : `Mgr@${values.username.trim().slice(0, 4).toUpperCase()}2026`;
    const payload: CreatePayload = { branchId: targetBranchId, name: values.fullName.trim(), username: values.username.trim(), email: values.email.trim(), phone: values.phone.trim(), password: tempPassword, status: values.initialStatus === 'Suspended' ? 'SUSPENDED' : 'ACTIVE' };
    const sig = JSON.stringify({ ...payload, password: hashSecretForFingerprint(tempPassword) });
    const idempotencyKey = resolveIdempotencyKey(createKeyRef, sig);
    try {
      await createMutation.mutateAsync({ payload, idempotencyKey });
      return 'created';
    } catch (err) {
      return isStaffDirectoryConflictError(err) ? 'duplicate' : 'blocked';
    }
  };
  const handleUpdateManagerStatus = useCallback((managerId: string, status: AdminStaffDirectoryManager['status']) => {
    if (updateMutation.isPending) return;
    const apiStatus = status === 'Suspended' ? 'SUSPENDED' : status === 'Deactivated' ? 'DEACTIVATED' : 'ACTIVE';
    updateMutation.mutate({ managerId, status, apiStatus, idempotencyKey: resolveIdempotencyKey(updateKeyRef, `${managerId}:${apiStatus}`) });
  }, [updateMutation]);
  const handleResetStaffPassword = useCallback((managerId: string, payload: AdminStaffResetPasswordPayload) => {
    if (resetPasswordMutation.isPending) return Promise.reject(new Error('Request already in progress'));
    const sig = JSON.stringify({ managerId, mode: payload.mode, requirePasswordChange: payload.requirePasswordChange, pwHash: hashSecretForFingerprint(payload.password ?? '') });
    return resetPasswordMutation.mutateAsync({ managerId, payload, idempotencyKey: resolveIdempotencyKey(resetPasswordKeyRef, sig) });
  }, [resetPasswordMutation]);
  const handleDeleteStaff = useCallback(async (managerId: string) => {
    if (deleteMutation.isPending) return;
    await deleteMutation.mutateAsync({ managerId, idempotencyKey: resolveIdempotencyKey(deleteKeyRef, managerId) });
  }, [deleteMutation]);
  const openManagerDetails = (manager: AdminStaffDirectoryManager) => { setViewingManager(manager); setManagerDetailTab('overview'); };
  const managerCounts = useMemo(() => ({
    all: managers.length,
    active: managers.filter((m) => m.status === 'Active').length,
    suspended: managers.filter((m) => m.status === 'Suspended').length,
    deactivated: managers.filter((m) => m.status === 'Deactivated').length,
  }), [managers]);
  const loadErrorMessage = managersQuery.isError ? fmtErr(managersQuery.error, 'LOAD_ERROR') : '';

  return { activeTab, setActiveTab, viewingManager, setViewingManager, managerDetailTab, setManagerDetailTab, navItems: ADMIN_STAFF_DIRECTORY_NAVIGATION, managers, dummyManagers: managers, managerCounts, isLoading: managersQuery.isPending, hasLoadError: managersQuery.isError, loadErrorMessage, retryLoadManagers: managersQuery.refetch, handleAddManager, handleUpdateManagerStatus, handleResetStaffPassword, isResettingPassword: resetPasswordMutation.isPending, handleDeleteStaff, isDeleting: deleteMutation.isPending, openManagerDetails } as const;
}
