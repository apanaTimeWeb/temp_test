'use client';
// DATA FLOW: coupons route -> page-scoped client state and query hooks -> admin_members_coupons_api -> backend.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ADMIN_COUPONS_QUERY_KEYS, buildCouponsScopeKey } from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons.query_keys';
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  fetchAdminCouponsKpis,
  updateAdminCoupon,
} from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';

export function useAdminMembersCouponsState() {
  const [showForm, setShowForm] = useState(false);
  return { showForm, setShowForm } as const;
}

/** Owns the live coupons list query with tenant/user/role-isolated cache keys. */
export function useAdminCouponsListQuery() {
  const currentUser = getCurrentUser('admin');
  const hasUser = Boolean(currentUser);
  const libraryId = currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? 'anon';
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(
    () =>
      hasUser
        ? { libraryId, branchId: 'all', userId, role }
        : { branchId: 'all' },
    [hasUser, libraryId, role, userId],
  );
  const scopeKey = buildCouponsScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;
  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  return useQuery({
    queryKey: ADMIN_COUPONS_QUERY_KEYS.list(scope, { mode: 'live' }),
    queryFn: () => fetchAdminCoupons({ limit: 100 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });
}

export function useAdminCouponsKpisQuery(branchId?: string) {
  const currentUser = getCurrentUser('admin');
  const hasUser = Boolean(currentUser);
  const libraryId = currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? 'anon';
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(
    () =>
      hasUser
        ? { libraryId, branchId: branchId ?? 'all', userId, role }
        : { branchId: branchId ?? 'all' },
    [branchId, hasUser, libraryId, role, userId],
  );
  return useQuery({
    queryKey: ADMIN_COUPONS_QUERY_KEYS.kpis(scope),
    queryFn: () => fetchAdminCouponsKpis(branchId),
    retry: false,
  });
}

export function useAdminCouponsMutations() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ targetId: string; key: string } | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminCoupon>[0]) => {
      const sig = JSON.stringify({ op: 'CREATE', payload });
      if (createKeyRef.current?.signature !== sig) createKeyRef.current = { signature: sig, key: createIdempotencyKey() };
      return createAdminCoupon(payload, createKeyRef.current.key);
    },
    onSuccess: () => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateAdminCoupon>[1] }) => {
      const sig = JSON.stringify({ op: 'UPDATE', id, payload });
      if (updateKeyRef.current?.signature !== sig) updateKeyRef.current = { signature: sig, key: createIdempotencyKey() };
      return updateAdminCoupon(id, payload, updateKeyRef.current.key);
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (deleteKeyRef.current?.targetId !== id) deleteKeyRef.current = { targetId: id, key: createIdempotencyKey() };
      return deleteAdminCoupon(id, deleteKeyRef.current.key);
    },
    onSuccess: () => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  return { createMutation, updateMutation, deleteMutation } as const;
}
