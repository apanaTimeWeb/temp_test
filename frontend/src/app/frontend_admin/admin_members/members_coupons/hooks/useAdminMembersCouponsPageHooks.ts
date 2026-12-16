'use client';
// DATA FLOW: coupons route -> page-scoped client state and query hooks -> admin_members_coupons_api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ADMIN_COUPONS_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons.query_keys';
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  updateAdminCoupon,
} from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminMembersCouponsState() {
  const [showForm, setShowForm] = useState(false);
  return { showForm, setShowForm } as const;
}

/** Owns the live coupons list query. */
export function useAdminCouponsListQuery() {
  return useQuery({
    queryKey: ADMIN_COUPONS_QUERY_KEYS.list({ branchId: 'all' }, { mode: 'live' }),
    queryFn: () => fetchAdminCoupons({ limit: 100 }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCouponsMutations() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ targetId: string; key: string } | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminCoupon>[0]) => {
      const sig = `${payload.code}:${payload.discountType}:${payload.discountValue}`;
      if (createKeyRef.current?.signature !== sig) {
        createKeyRef.current = { signature: sig, key: createIdempotencyKey() };
      }
      return createAdminCoupon(payload, createKeyRef.current.key);
    },
    onSuccess: () => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateAdminCoupon>[1] }) => {
      const sig = `${id}:${payload.status ?? ''}`;
      if (updateKeyRef.current?.signature !== sig) {
        updateKeyRef.current = { signature: sig, key: createIdempotencyKey() };
      }
      return updateAdminCoupon(id, payload, updateKeyRef.current.key);
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (deleteKeyRef.current?.targetId !== id) {
        deleteKeyRef.current = { targetId: id, key: createIdempotencyKey() };
      }
      return deleteAdminCoupon(id, deleteKeyRef.current.key);
    },
    onSuccess: () => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });

  return { createMutation, updateMutation, deleteMutation } as const;
}
