'use client';
// DATA FLOW: members_blacklist route/container -> this hook -> admin_members_blacklist_api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ADMIN_BLACKLIST_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist.query_keys';
import {
  createAdminBlacklistEntry,
  fetchAdminBlacklist,
  revokeAdminBlacklistEntry,
} from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import type { AdminBlacklistFormSchemaType } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';

/** Owns live blacklist server-state orchestration and mutations. */
export default function useAdminMembersBlacklistState() {
  const t = useTranslations('ADMIN_BLACKLIST');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId } = useAdminBranch();
  const [showForm, setShowForm] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AdminBlacklistRecord | null>(null);

  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const revokeKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const scope = useMemo(
    () => ({ branchId: selectedBranchId ?? 'all' }),
    [selectedBranchId],
  );

  const recordsQuery = useQuery({
    queryKey: ADMIN_BLACKLIST_QUERY_KEYS.list(scope, { mode: 'live' }),
    queryFn: () => fetchAdminBlacklist(selectedBranchId),
    placeholderData: keepPreviousData,
  });
  const records = recordsQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: Parameters<typeof createAdminBlacklistEntry>[0];
      idempotencyKey: string;
      banScope?: string;
    }) => createAdminBlacklistEntry(payload, idempotencyKey),
    onSuccess: (_data, variables) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
      const scopeMsg =
        (variables.banScope || 'NETWORK_WIDE') === 'NETWORK_WIDE'
          ? 'Network-Wide Ban Enforced across all branches'
          : 'Branch Ban Enforced';
      toast.success(`Student blacklisted successfully. ${scopeMsg}. Active seat revoked.`, {
        id: 'admin-blacklist-submit',
      });
      setShowForm(false);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), {
        id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-33-1',
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: ({
      id,
      reason,
      idempotencyKey,
    }: {
      id: string;
      reason: string;
      idempotencyKey: string;
      isRemoval?: boolean;
    }) => revokeAdminBlacklistEntry(id, reason, idempotencyKey),
    onSuccess: (_data, variables) => {
      revokeKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
      if (variables.isRemoval) {
        setSelectedRecord((current) => (current?.id === variables.id ? null : current));
        toast.success(t('DEMO_REMOVED'), {
          id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-56-4',
        });
        setRemoveId(null);
      } else {
        setSelectedRecord((cur) =>
          cur?.id === variables.id ? { ...cur, status: 'Pardoned', pardonReason: variables.reason } : cur,
        );
        toast.success('Ban revoked for student. Member access reinstated.', {
          id: `admin-blacklist-pardon-${variables.id}`,
        });
      }
    },
    onError: (err, variables) => {
      if (variables.isRemoval) {
        toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), {
          id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-50-3',
        });
        setRemoveId(null);
      } else {
        toast.error(err instanceof Error ? err.message : t('MUTATION_BLOCKED'), {
          id: 'admin-blacklist-pardon-blocked',
        });
      }
    },
  });

  const submit = (values: AdminBlacklistFormSchemaType) => {
    const signature = `${values.name.trim()}:${values.phone.trim()}:${values.reason.trim()}`;
    if (createKeyRef.current?.signature !== signature) {
      createKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    createMutation.mutate({
      payload: {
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
      },
      idempotencyKey: createKeyRef.current.key,
      banScope: values.banScope,
    });
  };

  const pardonStudent = (id: string, reason: string) => {
    const signature = `PARDON:${id}:${reason}`;
    if (revokeKeyRef.current?.signature !== signature) {
      revokeKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    revokeMutation.mutate({
      id,
      reason,
      idempotencyKey: revokeKeyRef.current.key,
      isRemoval: false,
    });
  };

  const confirmRemove = () => {
    if (!removeId) return;
    const targetId = removeId;
    const signature = `REMOVE:${targetId}`;
    if (revokeKeyRef.current?.signature !== signature) {
      revokeKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    revokeMutation.mutate({
      id: targetId,
      reason: 'Removed by admin',
      idempotencyKey: revokeKeyRef.current.key,
      isRemoval: true,
    });
  };

  return {
    recordsQuery,
    records,
    showForm,
    setShowForm,
    removeId,
    setRemoveId,
    selectedRecord,
    setSelectedRecord,
    submit,
    pardonStudent,
    confirmRemove,
  } as const;
}
