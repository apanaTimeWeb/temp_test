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
import { ADMIN_STAFF_DIRECTORY_NAVIGATION } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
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
import { toast } from 'sonner';

type CreatePayload = { branchId: string; name: string; username: string; email: string; phone: string; password?: string; status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' };
type UpdateVars = { managerId: string; status: AdminStaffDirectoryManager['status']; apiStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; idempotencyKey: string };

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
  const createKeyRef = useRef<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);
  const resetPasswordKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);
  const fmtErr = useCallback((err: unknown, key: string) => resolveAdminStaffDirectoryErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t(key) }), [t]);

  const managersQuery = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminStaffDirectory(selectedBranchId),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const rawManagers = useMemo(() => managersQuery.data ?? [], [managersQuery.data]);
  const managers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return rawManagers;
    return rawManagers.filter((m) => (m.branchId ? m.branchId.toLowerCase() === selectedBranch.id.toLowerCase() : !m.branch || m.branch === '—' || m.branch.toLowerCase().includes(selectedBranch.name.toLowerCase()) || selectedBranch.name.toLowerCase().includes(m.branch.toLowerCase())));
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
    const idempotencyKey = (createKeyRef.current ??= createIdempotencyKey());
    try {
      await createMutation.mutateAsync({
        payload: { branchId: targetBranchId, name: values.fullName.trim(), username: values.username.trim(), email: values.email.trim(), phone: values.phone.trim(), password: tempPassword, status: values.initialStatus === 'Suspended' ? 'SUSPENDED' : 'ACTIVE' },
        idempotencyKey,
      });
      return 'created';
    } catch (err) {
      return isStaffDirectoryConflictError(err) ? 'duplicate' : 'blocked';
    }
  };
  const handleUpdateManagerStatus = useCallback((managerId: string, status: AdminStaffDirectoryManager['status']) => {
    if (updateMutation.isPending) return;
    const apiStatus = status === 'Suspended' ? 'SUSPENDED' : status === 'Deactivated' ? 'DEACTIVATED' : 'ACTIVE';
    updateMutation.mutate({ managerId, status, apiStatus, idempotencyKey: (updateKeyRef.current ??= createIdempotencyKey()) });
  }, [updateMutation]);
  const handleResetStaffPassword = useCallback((managerId: string, payload: AdminStaffResetPasswordPayload) => {
    if (resetPasswordMutation.isPending) return Promise.reject(new Error('Request already in progress'));
    return resetPasswordMutation.mutateAsync({ managerId, payload, idempotencyKey: (resetPasswordKeyRef.current ??= createIdempotencyKey()) });
  }, [resetPasswordMutation]);
  const handleDeleteStaff = useCallback(async (managerId: string) => {
    if (deleteMutation.isPending) return;
    await deleteMutation.mutateAsync({ managerId, idempotencyKey: (deleteKeyRef.current ??= createIdempotencyKey()) });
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
