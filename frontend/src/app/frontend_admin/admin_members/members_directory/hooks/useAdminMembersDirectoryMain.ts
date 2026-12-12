'use client';
// DATA FLOW: members_directory route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import {
  createAdminDirectoryMember,
  fetchAdminMembersDirectory,
  updateAdminDirectoryMember,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { ADMIN_MEMBERS_DETAIL_NAVIGATION, ADMIN_MEMBERS_DIRECTORY_NAVIGATION, resolveAdminMembersDirectoryView } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { useAdminMembersDirectoryDemoState } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryDemoState';
import type { AdminMembersCreateFormValues, AdminMembersDetailTab, AdminMembersDirectoryTab, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export default function useAdminMembersDirectoryMain() {
  const t = useTranslations('ADMIN_MEMBERS');
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranchId, selectedBranch, branches } = useAdminBranch();
  const [liveMembers, setLiveMembers] = useState<readonly AdminMembersMember[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const [localActiveTab, setLocalActiveTab] = useState<AdminMembersDirectoryTab>(() => resolveAdminMembersDirectoryView(requestedTab));
  const [viewingMember, setViewingMember] = useState<AdminMembersMember | null>(null);
  const [editingMember, setEditingMember] = useState<AdminMembersMember | null>(null);
  const [detailTab, setDetailTab] = useState<AdminMembersDetailTab>('profile');
  const demo = useAdminMembersDirectoryDemoState(isDemoMode);

  useEffect(() => {
    if (requestedTab) setLocalActiveTab(resolveAdminMembersDirectoryView(requestedTab));
  }, [requestedTab]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminMembersDirectory(selectedBranchId)
      .then((rows) => { if (active) setLiveMembers(rows); })
      .catch((err) => {
        if (active) {
          setLiveMembers([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load members directory', { id: 'admin-members-directory-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode, selectedBranchId]);

  const setActiveTab = useCallback((tab: AdminMembersDirectoryTab) => {
    setLocalActiveTab(tab);
    const next = new URLSearchParams(searchParams.toString());
    next.set('view', tab);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const handleAction = (_action: string, member: AdminMembersMember) => setEditingMember(member);

  const handleSaveDemoMember = (member: AdminMembersMember, values: AdminMembersCreateFormValues) => {
    if (!isDemoMode) {
      void updateAdminDirectoryMember(member.id, { name: values.name.trim(), phone: values.phone.trim() })
        .then((updated) => {
          if (updated) {
            setLiveMembers((current) => current.map((c) => (c.id === member.id ? updated : c)));
            setViewingMember((current) => (current?.id === member.id ? updated : current));
          }
          setEditingMember(null);
          toast.success(t('MEMBER_UPDATE_DEMO_SUCCESS', { name: values.name.trim() }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2' });
        })
        .catch((err) => toast.error(err instanceof Error ? err.message : t('MEMBER_EDIT_UNAVAILABLE'), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2' }));
      return;
    }
    const updatedMember: AdminMembersMember = { ...member, ...values, name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), plan: values.plan.trim() };
    demo.setDemoMembers((current) => current.map((c) => (c.id === member.id ? updatedMember : c)));
    setViewingMember((current) => (current?.id === member.id ? updatedMember : current));
    setEditingMember(null);
    toast.success(t('MEMBER_UPDATE_DEMO_SUCCESS', { name: updatedMember.name }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-85-3' });
  };

  const handleAddMember = (values: AdminMembersCreateFormValues) => {
    if (!isDemoMode) {
      const targetBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
      if (!targetBranchId) { toast.error('No active branch available for member enrollment.', { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4' }); return; }
      const todayIso = new Date().toISOString().slice(0, 10);
      const nextMonthIso = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      void createAdminDirectoryMember({
        branchId: targetBranchId, name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), joinDate: todayIso, expiryDate: nextMonthIso, category: values.plan.trim() || undefined,
      })
        .then((created) => {
          if (created) setLiveMembers((current) => [created, ...current]);
          setActiveTab('all');
          toast.success(t('DEMO_MEMBER_CREATED', { name: values.name.trim() }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-104-5' });
        })
        .catch((err) => toast.error(err instanceof Error ? err.message : t('PERSISTENCE_BLOCKED'), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4' }));
      return;
    }
    const newMember = demo.addDemoMember(values);
    setActiveTab('all');
    toast.success(t('DEMO_MEMBER_CREATED', { name: newMember.name }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-104-5' });
  };

  const handleBulkAddMembers = (newMembers: Array<Omit<AdminMembersMember, 'id' | 'status' | 'feeStatus' | 'expiryDate'>>) => {
    if (!isDemoMode) {
      const targetBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
      if (!targetBranchId) { toast.error('No active branch available for member import.', { id: 'admin_members-bulk-import-blocked' }); return; }
      const todayIso = new Date().toISOString().slice(0, 10);
      const nextMonthIso = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      void Promise.allSettled(
        newMembers.map((m) => createAdminDirectoryMember({ branchId: targetBranchId, name: m.name.trim(), email: m.email.trim(), phone: m.phone.trim(), joinDate: todayIso, expiryDate: nextMonthIso, category: m.plan.trim() || undefined }))
      ).then((results) => {
        const succeeded = results.filter((r): r is PromiseFulfilledResult<AdminMembersMember | null> => r.status === 'fulfilled').map((r) => r.value).filter((v): v is AdminMembersMember => v !== null);
        const failedCount = results.filter((r) => r.status === 'rejected').length;
        if (succeeded.length > 0) { setLiveMembers((current) => [...succeeded, ...current]); setActiveTab('all'); toast.success(`Successfully imported ${succeeded.length} students into directory.`, { id: 'admin-members-bulk-imported' }); }
        if (failedCount > 0) toast.error(`${failedCount} student(s) failed to import.`, { id: 'admin_members-bulk-import-blocked' });
      });
      return;
    }
    const created = demo.bulkAddDemoMembers(newMembers);
    setActiveTab('all');
    toast.success(`Successfully imported ${created.length} students into directory.`, { id: 'admin-members-bulk-imported' });
  };

  return {
    activeTab: localActiveTab, setActiveTab, viewingMember, setViewingMember, detailTab, setDetailTab,
    mainNav: ADMIN_MEMBERS_DIRECTORY_NAVIGATION, detailNav: ADMIN_MEMBERS_DETAIL_NAVIGATION,
    dummyMembers: isDemoMode ? demo.demoMembers : liveMembers, editingMember, setEditingMember,
    handleSaveDemoMember, demoCategories: demo.demoCategories, demoDepartments: demo.demoDepartments, demoRenewals: demo.demoRenewals,
    createDemoCategory: demo.createDemoCategory, createDemoDepartment: demo.createDemoDepartment, recordDemoRenewalReminder: demo.recordDemoRenewalReminder,
    isDemoMode, handleAction, handleAddMember, handleBulkAddMembers,
    openMemberDetails: (member: AdminMembersMember) => { setViewingMember(member); setDetailTab('profile'); },
  } as const;
}
