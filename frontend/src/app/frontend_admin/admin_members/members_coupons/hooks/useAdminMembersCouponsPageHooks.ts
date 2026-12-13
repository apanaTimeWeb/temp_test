'use client';
// DATA FLOW: coupons route -> page-scoped client state and query hooks -> admin_members_coupons_api -> backend.
import { ADMIN_COUPONS_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons.query_keys';
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
} from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

export function useAdminMembersCouponsState() {
  const [showForm, setShowForm] = useState(false);
  return { showForm, setShowForm } as const;
}

/** Owns the live coupons list query. */
export function useAdminCouponsListQuery() {
  return useQuery({
    queryKey: ADMIN_COUPONS_QUERY_KEYS.list({ mode: 'live' }),
    queryFn: () => fetchAdminCoupons(),
  });
}

export function useAdminCouponsMutations() {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminCoupon>[0]) => createAdminCoupon(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCoupon(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.all });
    },
  });
  return { createMutation, deleteMutation } as const;
}
