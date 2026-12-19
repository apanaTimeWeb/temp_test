'use client';
// DATA FLOW: staff_directory route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import {
  type AdminStaffResetPasswordPayload,
  createAdminStaffMember,
  deleteAdminStaffMember,
  fetchAdminStaffDirectory,
  resetAdminStaffPassword,
  updateAdminStaffMember,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import { ADMIN_STAFF_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { ADMIN_STAFF_DIRECTORY_NAVIGATION } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryCreateManagerFormValues,AdminStaffDirectoryManager,AdminStaffDirectoryTab } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryManagerDetailTab } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { usePathname,useRouter,useSearchParams } from 'next/navigation';
import { useCallback,useMemo,useRef,useState } from 'react';

export default function useAdminStaffDirectory() {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const activeTab: AdminStaffDirectoryTab = ADMIN_STAFF_DIRECTORY_NAVIGATION.some((item) => item.id === requestedTab) ? requestedTab as AdminStaffDirectoryTab : 'all';
  const setActiveTab = useCallback((tab: AdminStaffDirectoryTab) => { const next = new URLSearchParams(searchParams.toString()); next.set('view', tab); router.push(`${pathname}?${next.toString()}`, { scroll: false }); }, [pathname, router, searchParams]);
  const [viewingManager, setViewingManager] = useState<AdminStaffDirectoryManager | null>(null);
  const [managerDetailTab, setManagerDetailTab] = useState<AdminStaffDirectoryManagerDetailTab>('overview');
  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);
  const resetPasswordKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);

  const managersQuery = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list({ branchId: selectedBranchId }),
    queryFn: () => fetchAdminStaffDirectory(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const rawManagers = useMemo(() => managersQuery.data ?? [], [managersQuery.data]);
  const managers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return rawManagers;
    return rawManagers.filter((m) => {
      if (m.branchId) return m.branchId.toLowerCase() === selectedBranch.id.toLowerCase();
      return !m.branch ||
        m.branch === '—' ||
        m.branch.toLowerCase().includes(selectedBranch.name.toLowerCase()) ||
        selectedBranch.name.toLowerCase().includes(m.branch.toLowerCase());
    });
  }, [rawManagers, isAllBranches, selectedBranch]);
  const isLoading = managersQuery.isPending;
  const hasLoadError = managersQuery.isError;

  const createMutation = useMutation({
    mutationFn: (vars: {
      payload: {
        branchId: string;
        name: string;
        username: string;
        email: string;
        phone: string;
        password?: string;
        status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
      };
      idempotencyKey: string;
    }) => createAdminStaffMember(vars.payload, vars.idempotencyKey),
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      setActiveTab('all');
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('CREATE_ERROR'), { id: 'admin-staff-directory-create-error' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (vars: {
      managerId: string;
      status: AdminStaffDirectoryManager['status'];
      apiStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
      idempotencyKey: string;
    }) => updateAdminStaffMember(vars.managerId, { status: vars.apiStatus }, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      updateKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      if (viewingManager && viewingManager.id === vars.managerId) {
        setViewingManager((prev) => (prev ? { ...prev, status: vars.status } : null));
      }
      const statusText = vars.status === 'Active' ? t('STATUS_ACTIVE') : vars.status === 'Suspended' ? t('STATUS_SUSPENDED') : t('STATUS_DEACTIVATED');
      toast.success(t('STATUS_UPDATE_SUCCESS', { status: statusText }), { id: 'admin-staff-directory-status-updated' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('STATUS_UPDATE_ERROR'), { id: 'admin-staff-directory-status-error' });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (vars: { managerId: string; payload: AdminStaffResetPasswordPayload; idempotencyKey: string }) =>
      resetAdminStaffPassword(vars.managerId, vars.payload, vars.idempotencyKey),
    onSuccess: async () => {
      resetPasswordKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      toast.success(t('RESET_PASSWORD_SUCCESS'), { id: 'admin-staff-directory-password-reset' });
    },
    onError: (err) => {
      resetPasswordKeyRef.current = null;
      toast.error(err instanceof ApiResponseError ? err.message : t('RESET_PASSWORD_ERROR'), { id: 'admin-staff-directory-password-reset-error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (vars: { managerId: string; idempotencyKey: string }) => deleteAdminStaffMember(vars.managerId, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      if (viewingManager && viewingManager.id === vars.managerId) {
        setViewingManager(null);
      }
      toast.success(t('DELETE_SUCCESS'), { id: 'admin-staff-directory-deleted' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('DELETE_ERROR'), { id: 'admin-staff-directory-delete-error' });
    },
  });

  const handleAddManager = async (values: AdminStaffDirectoryCreateManagerFormValues): Promise<'created' | 'duplicate' | 'blocked'> => {
    const targetBranchId = /^[0-9a-f]{8}-/i.test(values.branchId)
      ? values.branchId
      : (selectedBranch?.id ?? branches[0]?.id);
    if (!targetBranchId) return 'blocked';
    const duplicate = managers.some(
      (m) => m.username.toLowerCase() === values.username.trim().toLowerCase() || m.email.toLowerCase() === values.email.trim().toLowerCase(),
    );
    if (duplicate) return 'duplicate';
    const tempPassword =
      values.passwordSetup === 'manual'
        ? (values.manualPassword?.trim() ?? '')
        : `Mgr@${values.username.trim().slice(0, 4).toUpperCase()}2026`;
    const idempotencyKey = createKeyRef.current ?? (createKeyRef.current = createIdempotencyKey());
    try {
      await createMutation.mutateAsync({
        payload: {
          branchId: targetBranchId,
          name: values.fullName.trim(),
          username: values.username.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          password: tempPassword,
          status: values.initialStatus === 'Suspended' ? 'SUSPENDED' : 'ACTIVE',
        },
        idempotencyKey,
      });
      return 'created';
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('409') || msg.includes('already exists') || msg.includes('conflict')) {
        return 'duplicate';
      }
      return 'blocked';
    }
  };
  const handleUpdateManagerStatus = useCallback((managerId: string, status: AdminStaffDirectoryManager['status']) => {
    const apiStatus = status === 'Suspended' ? 'SUSPENDED' : status === 'Deactivated' ? 'DEACTIVATED' : 'ACTIVE';
    const idempotencyKey = updateKeyRef.current ?? (updateKeyRef.current = createIdempotencyKey());
    updateMutation.mutate({ managerId, status, apiStatus, idempotencyKey });
  }, [updateMutation]);
  const handleResetStaffPassword = useCallback(
    (managerId: string, payload: AdminStaffResetPasswordPayload) => {
      const idempotencyKey = resetPasswordKeyRef.current ?? (resetPasswordKeyRef.current = createIdempotencyKey());
      return resetPasswordMutation.mutateAsync({ managerId, payload, idempotencyKey });
    },
    [resetPasswordMutation],
  );
  const handleDeleteStaff = useCallback(async (managerId: string) => {
    const idempotencyKey = deleteKeyRef.current ?? (deleteKeyRef.current = createIdempotencyKey());
    await deleteMutation.mutateAsync({ managerId, idempotencyKey });
  }, [deleteMutation]);
  const openManagerDetails = (manager: AdminStaffDirectoryManager) => { setViewingManager(manager); setManagerDetailTab('overview'); };
  const managerCounts = useMemo(() => ({ all: managers.length, active: managers.filter((manager) => manager.status === 'Active').length, suspended: managers.filter((manager) => manager.status === 'Suspended').length, deactivated: managers.filter((manager) => manager.status === 'Deactivated').length }), [managers]);
  return { activeTab, setActiveTab, viewingManager, setViewingManager, managerDetailTab, setManagerDetailTab, navItems: ADMIN_STAFF_DIRECTORY_NAVIGATION, managers, dummyManagers: managers, managerCounts, isLoading, hasLoadError, retryLoadManagers: managersQuery.refetch, handleAddManager, handleUpdateManagerStatus, handleResetStaffPassword, isResettingPassword: resetPasswordMutation.isPending, handleDeleteStaff, isDeleting: deleteMutation.isPending, openManagerDetails } as const;
}
