'use client';
// DATA FLOW: members_blacklist route/container -> this hook -> admin_members_blacklist_api -> backend.

import { ADMIN_BLACKLIST_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist.query_keys';
import { createAdminBlacklistEntry, fetchAdminBlacklist, revokeAdminBlacklistEntry } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import type { AdminBlacklistFormSchemaType } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

/** Owns live blacklist server-state orchestration and mutations. */
export default function useAdminMembersBlacklistState() {
  const t = useTranslations('ADMIN_BLACKLIST');
  const queryClient = useQueryClient();
  const { selectedBranch } = useAdminBranch();
  const [showForm, setShowForm] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AdminBlacklistRecord | null>(null);
  const recordsQuery = useQuery({
    queryKey: ADMIN_BLACKLIST_QUERY_KEYS.list({ mode: 'live' }),
    queryFn: () => fetchAdminBlacklist(),
  });
  const records = recordsQuery.data ?? [];

  const submit = (values: AdminBlacklistFormSchemaType) => {
    void createAdminBlacklistEntry({
      ...(selectedBranch?.id ? { branchId: selectedBranch.id } : {}),
      studentName: values.name.trim(),
      phone: values.phone.trim(),
      reason: values.reason.trim(),
      blacklistedBy: 'Admin',
      ...(values.previousSeat?.trim() ? { previousSeat: values.previousSeat.trim() } : {}),
      ...(values.category ? { category: values.category } : {}),
      ...(values.banScope ? { banScope: values.banScope } : {}),
      ...(values.banDuration ? { banDuration: values.banDuration } : {}),
      ...(values.incidentDate ? { incidentDate: values.incidentDate } : {}),
      ...(values.incidentLocation?.trim() ? { incidentLocation: values.incidentLocation.trim() } : {}),
      ...(values.firRefNo?.trim() ? { firRefNo: values.firRefNo.trim() } : {}),
      revokedSeat: values.revokeSeat ?? true,
      revokedLocker: values.revokeLocker ?? true,
      blockedBiometric: values.blockBiometric ?? true,
      confiscatedDeposit: values.confiscateDeposit ?? false,
      ...(values.incidentNotes?.trim() ? { incidentNotes: values.incidentNotes.trim() } : {}),
    })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
        const scopeMsg = (values.banScope || 'NETWORK_WIDE') === 'NETWORK_WIDE' ? 'Network-Wide Ban Enforced across all branches' : 'Branch Ban Enforced';
        toast.success(`Student blacklisted successfully. ${scopeMsg}. Active seat revoked.`, { id: 'admin-blacklist-submit' });
        setShowForm(false);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-33-1' });
      });
  };

  const pardonStudent = (id: string, reason: string) => {
    void revokeAdminBlacklistEntry(id, reason)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
        setSelectedRecord((cur) => (cur?.id === id ? { ...cur, status: 'Pardoned', pardonReason: reason } : cur));
        toast.success('Ban revoked for student. Member access reinstated.', { id: `admin-blacklist-pardon-${id}` });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), { id: 'admin-blacklist-pardon-blocked' });
      });
  };

  const confirmRemove = () => {
    if (!removeId) return;
    const targetId = removeId;
    void revokeAdminBlacklistEntry(targetId, 'Removed by admin')
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
        setSelectedRecord((current) => (current?.id === targetId ? null : current));
        toast.success(t('DEMO_REMOVED'), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-56-4' });
        setRemoveId(null);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-50-3' });
        setRemoveId(null);
      });
  };

  return { recordsQuery, records, showForm, setShowForm, removeId, setRemoveId, selectedRecord, setSelectedRecord, submit, pardonStudent, confirmRemove } as const;
}
