'use client';
// DATA FLOW: members_blacklist route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_BLACKLIST_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist.query_keys';
import { createAdminBlacklistEntry, fetchAdminBlacklist, revokeAdminBlacklistEntry } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { ADMIN_BLACKLIST_DEMO_FIXTURES } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.demo_data';
import { ADMIN_BLACKLIST_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import type { AdminBlacklistFormSchemaType } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

/** Owns blacklist server-state orchestration and explicitly demo-only mutations. */
export default function useAdminMembersBlacklistState() {
  const t = useTranslations('ADMIN_BLACKLIST');
  const isDemoMode = isFrontendDemoModeEnabled();
  const queryClient = useQueryClient();
  const { selectedBranch } = useAdminBranch();
  const [demoRecordsOverride, setDemoRecordsOverride] = useState<AdminBlacklistRecord[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AdminBlacklistRecord | null>(null);
  const recordsQuery = useQuery({
    queryKey: ADMIN_BLACKLIST_QUERY_KEYS.list({ mode: isDemoMode ? 'demo' : 'live' }),
    queryFn: () => isDemoMode ? Promise.resolve([...ADMIN_BLACKLIST_DEMO_FIXTURES]) : fetchAdminBlacklist(),
    initialData: isDemoMode ? [...ADMIN_BLACKLIST_DEMO_FIXTURES] : undefined,
  });
  const records = isDemoMode ? demoRecordsOverride ?? recordsQuery.data ?? [] : recordsQuery.data ?? [];

  const submit = (values: AdminBlacklistFormSchemaType) => {
    if (!isDemoMode) {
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
      return;
    }
    const newRecord: AdminBlacklistRecord = {
      id: `demo-blacklist-${Date.now()}`,
      name: values.name.trim(),
      phone: values.phone.trim(),
      reason: values.reason.trim(),
      blacklistedBy: t('DEMO_ADMIN_NAME'),
      blacklistedOn: format(new Date(), 'yyyy-MM-dd'),
      previousSeat: values.previousSeat?.trim() || '—',
      status: ADMIN_BLACKLIST_STATUS_VALUES[0],
      branch: values.branch || 'Downtown Central',
      category: values.category || 'INDISCIPLINE_MISCONDUCT',
      banScope: values.banScope || 'NETWORK_WIDE',
      banDuration: values.banDuration || 'PERMANENT',
      revokedSeat: values.revokeSeat ?? true,
      revokedLocker: values.revokeLocker ?? true,
      blockedBiometric: values.blockBiometric ?? true,
      confiscatedDeposit: values.confiscateDeposit ?? false,
      incidentDate: values.incidentDate || format(new Date(), 'yyyy-MM-dd'),
      incidentLocation: values.incidentLocation || 'Reading Hall',
      firRefNo: values.firRefNo || undefined,
      incidentNotes: values.incidentNotes || values.reason.trim(),
    };
    setDemoRecordsOverride([newRecord, ...records]);
    const scopeMsg = newRecord.banScope === 'NETWORK_WIDE' ? 'Network-Wide Ban Enforced across all branches' : 'Branch Ban Enforced';
    toast.success(`Student blacklisted successfully. ${scopeMsg}. Active seat revoked.`, { id: 'admin-blacklist-submit' });
    setShowForm(false);
  };

  const pardonStudent = (id: string, reason: string) => {
    if (!isDemoMode) {
      void revokeAdminBlacklistEntry(id, reason)
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
          setSelectedRecord((cur) => (cur?.id === id ? { ...cur, status: 'Pardoned', pardonReason: reason } : cur));
          toast.success(`Ban revoked for student. Member access reinstated.`, { id: `admin-blacklist-pardon-${id}` });
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), { id: 'admin-blacklist-pardon-blocked' });
        });
      return;
    }
    const today = format(new Date(), 'yyyy-MM-dd');
    setDemoRecordsOverride(
      records.map((r) =>
        r.id === id
          ? {
              ...r,
              status: 'Pardoned',
              pardonReason: reason,
              pardonDate: today,
              pardonedBy: 'Chief Admin',
            }
          : r
      )
    );
    setSelectedRecord((cur) =>
      cur?.id === id
        ? {
            ...cur,
            status: 'Pardoned',
            pardonReason: reason,
            pardonDate: today,
            pardonedBy: 'Chief Admin',
          }
        : cur
    );
    toast.success(`Ban revoked for student. Member access reinstated.`, { id: `admin-blacklist-pardon-${id}` });
  };

  const confirmRemove = () => {
    if (!removeId) return;
    if (!isDemoMode) {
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
      return;
    }
    setDemoRecordsOverride(records.filter((record) => record.id !== removeId));
    setSelectedRecord((current) => current?.id === removeId ? null : current);
    toast.info(t('DEMO_REMOVED'), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-56-4' });
    setRemoveId(null);
  };

  return { isDemoMode, recordsQuery, records, showForm, setShowForm, removeId, setRemoveId, selectedRecord, setSelectedRecord, submit, pardonStudent, confirmRemove } as const;
}
