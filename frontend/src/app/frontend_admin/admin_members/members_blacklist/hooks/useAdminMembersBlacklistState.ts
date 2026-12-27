'use client';
// DATA FLOW: members_blacklist route/container -> this hook -> admin_members_blacklist_api -> backend.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { ADMIN_BLACKLIST_QUERY_KEYS, buildBlacklistScopeKey } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist.query_keys';
import { createAdminBlacklistEntry, fetchAdminBlacklist, revokeAdminBlacklistEntry } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import type { AdminBlacklistFormSchemaType } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { buildAdminMembersBlacklistPayload } from '@/app/frontend_admin/admin_members/members_blacklist/utils/buildAdminMembersBlacklistPayload';
import { resolveAdminMembersBlacklistErrorMessage } from '@/app/frontend_admin/admin_members/members_blacklist/utils/resolveAdminMembersBlacklistErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';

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
  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );
  const scopeKey = buildBlacklistScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;
  useEffect(() => {
    if (prevScopeKeyRef.current !== scopeKey) {
      setSelectedRecord(null); setRemoveId(null); setShowForm(false); createKeyRef.current = null; revokeKeyRef.current = null;
    }
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const resolveError = (err: unknown, fallbackKey = 'MUTATION_BLOCKED') =>
    resolveAdminMembersBlacklistErrorMessage(err, (k) => t(k), fallbackKey);

  const recordsQuery = useQuery({
    queryKey: ADMIN_BLACKLIST_QUERY_KEYS.list(scope, { mode: 'live', pageSize: 100 }),
    // fetchAdminBlacklist performs bounded multi-page loading (limit: 100, maxPages: 50).
    queryFn: () => fetchAdminBlacklist(selectedBranchId, { limit: 100 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });
  const records = recordsQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: Parameters<typeof createAdminBlacklistEntry>[0]; idempotencyKey: string; banScope?: string }) =>
      createAdminBlacklistEntry(payload, idempotencyKey),
    onSuccess: (_data, variables) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
      const scopeKeyMsg = (variables.banScope || 'NETWORK_WIDE') === 'NETWORK_WIDE' ? t('BAN_SCOPE_NETWORK_ENFORCED') : t('BAN_SCOPE_BRANCH_ENFORCED');
      toast.success(t('BLACKLIST_CREATED_TOAST', { scope: scopeKeyMsg }), { id: 'admin-blacklist-submit' });
      setShowForm(false);
    },
    onError: (err) => {
      toast.error(resolveError(err), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-33-1' });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: ({ id, reason, idempotencyKey }: { id: string; reason: string; idempotencyKey: string; isRemoval?: boolean; onDone?: () => void }) =>
      revokeAdminBlacklistEntry(id, reason, idempotencyKey),
    onSuccess: (_data, variables) => {
      revokeKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_BLACKLIST_QUERY_KEYS.all });
      if (variables.isRemoval) {
        setSelectedRecord((current) => (current?.id === variables.id ? null : current));
        toast.success(t('DEMO_REMOVED'), { id: 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-56-4' });
        setRemoveId(null);
      } else {
        setSelectedRecord((cur) => (cur?.id === variables.id ? { ...cur, status: 'Pardoned', pardonReason: variables.reason } : cur));
        toast.success(t('BAN_REVOKED_TOAST'), { id: `admin-blacklist-pardon-${variables.id}` });
        variables.onDone?.();
      }
    },
    onError: (err, variables) => {
      toast.error(resolveError(err), {
        id: variables.isRemoval ? 'admin_members-members_blacklist-hooks-useAdminMembersBlacklistState-toast-50-3' : 'admin-blacklist-pardon-blocked',
      });
    },
  });

  const submit = (values: AdminBlacklistFormSchemaType) => {
    const payload = buildAdminMembersBlacklistPayload(values, selectedBranch?.id);
    const signature = JSON.stringify({ op: 'CREATE', payload });
    if (createKeyRef.current?.signature !== signature) createKeyRef.current = { signature, key: createIdempotencyKey() };
    createMutation.mutate({ payload, idempotencyKey: createKeyRef.current.key, banScope: values.banScope });
  };

  const runRevoke = (id: string, reason: string, isRemoval: boolean, onDone?: () => void) => {
    const signature = JSON.stringify({ op: isRemoval ? 'REMOVE' : 'PARDON', id, reason: reason.trim() });
    if (revokeKeyRef.current?.signature !== signature) revokeKeyRef.current = { signature, key: createIdempotencyKey() };
    revokeMutation.mutate({ id, reason, idempotencyKey: revokeKeyRef.current.key, isRemoval, onDone });
  };

  return {
    recordsQuery, records, showForm, setShowForm, removeId, setRemoveId,
    selectedRecord, setSelectedRecord, submit,
    isCreating: createMutation.isPending,
    isRevoking: revokeMutation.isPending,
    pardonStudent: (id: string, reason: string, onDone?: () => void) => runRevoke(id, reason, false, onDone),
    confirmRemove: () => { if (removeId) runRevoke(removeId, 'Removed by admin', true); },
  } as const;
}
