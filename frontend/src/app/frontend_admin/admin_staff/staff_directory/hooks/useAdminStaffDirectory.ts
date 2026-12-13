'use client';
// DATA FLOW: staff_directory route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import { createAdminStaffMember, fetchAdminStaffDirectory, updateAdminStaffMember } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import { ADMIN_STAFF_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { ADMIN_STAFF_DIRECTORY_NAVIGATION } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryCreateManagerFormValues,AdminStaffDirectoryManager,AdminStaffDirectoryTab } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryManagerDetailTab } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePathname,useRouter,useSearchParams } from 'next/navigation';
import { useCallback,useMemo,useState } from 'react';

export default function useAdminStaffDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const activeTab: AdminStaffDirectoryTab = ADMIN_STAFF_DIRECTORY_NAVIGATION.some((item) => item.id === requestedTab) ? requestedTab as AdminStaffDirectoryTab : 'all';
  const setActiveTab = useCallback((tab: AdminStaffDirectoryTab) => { const next = new URLSearchParams(searchParams.toString()); next.set('view', tab); router.push(`${pathname}?${next.toString()}`, { scroll: false }); }, [pathname, router, searchParams]);
  const [viewingManager, setViewingManager] = useState<AdminStaffDirectoryManager | null>(null);
  const [managerDetailTab, setManagerDetailTab] = useState<AdminStaffDirectoryManagerDetailTab>('overview');
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const queryClient = useQueryClient();
  const managersQuery = useQuery({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(), queryFn: fetchAdminStaffDirectory });
  const rawManagers = managersQuery.data ?? [];
  const managers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return rawManagers;
    return rawManagers.filter((m) =>
      !m.branch ||
      m.branch.toLowerCase().includes(selectedBranch.name.toLowerCase()) ||
      selectedBranch.name.toLowerCase().includes(m.branch.toLowerCase())
    );
  }, [rawManagers, isAllBranches, selectedBranch]);
  const isLoading = managersQuery.isPending;
  const hasLoadError = managersQuery.isError;
  const handleAddManager = (values: AdminStaffDirectoryCreateManagerFormValues): 'created' | 'duplicate' | 'blocked' => {
    const targetBranchId = /^[0-9a-f]{8}-/i.test(values.branchId)
      ? values.branchId
      : (selectedBranch?.id ?? branches[0]?.id);
    if (!targetBranchId) return 'blocked';
    const duplicate = managers.some(
      (m) => m.username.toLowerCase() === values.username.trim().toLowerCase() || m.email.toLowerCase() === values.email.trim().toLowerCase(),
    );
    if (duplicate) return 'duplicate';
    const tempPassword = `Mgr@${values.username.trim().slice(0, 4).toUpperCase()}2026`;
    void createAdminStaffMember({
      branchId: targetBranchId,
      name: values.fullName.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      password: tempPassword,
      status: values.initialStatus === 'Suspended' ? 'SUSPENDED' : 'ACTIVE',
    })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
        setActiveTab('all');
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to create staff member', { id: 'admin-staff-directory-create-error' });
      });
    return 'created';
  };
  const handleUpdateManagerStatus = useCallback((managerId: string, status: AdminStaffDirectoryManager['status']) => {
    const apiStatus = status === 'Suspended' ? 'SUSPENDED' : status === 'Deactivated' ? 'DEACTIVATED' : 'ACTIVE';
    void updateAdminStaffMember(managerId, { status: apiStatus })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
        if (viewingManager && viewingManager.id === managerId) {
          setViewingManager((prev) => (prev ? { ...prev, status } : null));
        }
        toast.success(`Staff status updated to ${status}`, { id: 'admin-staff-directory-status-updated' });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to update staff status', { id: 'admin-staff-directory-status-error' });
      });
  }, [queryClient, viewingManager]);
  const openManagerDetails = (manager: AdminStaffDirectoryManager) => { setViewingManager(manager); setManagerDetailTab('overview'); };
  const managerCounts = useMemo(() => ({ all: managers.length, active: managers.filter((manager) => manager.status === 'Active').length, suspended: managers.filter((manager) => manager.status === 'Suspended').length, deactivated: managers.filter((manager) => manager.status === 'Deactivated').length }), [managers]);
  return { activeTab, setActiveTab, viewingManager, setViewingManager, managerDetailTab, setManagerDetailTab, navItems: ADMIN_STAFF_DIRECTORY_NAVIGATION, managers, dummyManagers: managers, managerCounts, isLoading, hasLoadError, retryLoadManagers: managersQuery.refetch, handleAddManager, handleUpdateManagerStatus, openManagerDetails } as const;
}
