'use client';

import {
  createManagerGroupAdmissionBatch,
  fetchManagerGroupAdmissionBatches,
  fetchManagerGroupAdmissionOptions,
  type CreateManagerGroupAdmissionPayload,
  type GroupAdmissionOptionsPayload,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.query_keys';
import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import type { ManagerMembersGroupAdmissionTenantScope } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionTypes';
import {
  extractGroupErrorMeta,
  nextGroupIdempotencyKey,
  resolveGroupErrorKey,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

type GroupBatchList = Awaited<ReturnType<typeof fetchManagerGroupAdmissionBatches>>;
const EMPTY_GROUPS: GroupBatchList = [];

/** DATA FLOW: Tenant scope -> TanStack Query v5 batches + options queries -> idempotent POST mutation -> invalidated cache. */
export function useManagerMembersGroupAdmissionData(scope: ManagerMembersGroupAdmissionTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_group_admission.errors');
  const queryClient = useQueryClient();
  const batchKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(() => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }), [scope.tenantId, scope.branchId, scope.userId]);
  const batchesQuery = useQuery({ queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.batches(tenantScope), queryFn: fetchManagerGroupAdmissionBatches, staleTime: 30_000 });
  const optionsQuery = useQuery({ queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.options(tenantScope), queryFn: fetchManagerGroupAdmissionOptions, staleTime: 60_000 });

  const createBatchMutation = useMutation({
    mutationFn: async (payload: CreateManagerGroupAdmissionPayload) => {
      const key = nextGroupIdempotencyKey(batchKeyRef, JSON.stringify(payload), createIdempotencyKey);
      return createManagerGroupAdmissionBatch(payload, key);
    },
    onSuccess: async () => {
      batchKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const meta = extractGroupErrorMeta(err);
      logger.warn('Failed to create group admission batch', meta);
      toast.error(tErrors(resolveGroupErrorKey(meta.statusCode, meta.errorCode)), { id: 'group-manual-error' });
    },
  });

  const recentGroups = batchesQuery.data ?? EMPTY_GROUPS;
  const admissionOptions: GroupAdmissionOptionsPayload | null = optionsQuery.data ?? null;

  const submitManualBatch = useCallback(
    async (confirmedBatchName: string, students: GroupStudentEntry[]): Promise<boolean> => {
      const opts = admissionOptions ?? (await optionsQuery.refetch()).data;
      const branchId = opts?.branchId || opts?.branches?.[0]?.id;
      const plans = opts?.plans ?? [];
      const shifts = opts?.shifts ?? [];
      const allSeats = opts?.availableSeats ?? opts?.seats ?? [];
      const freeSeats = allSeats.filter((s) => !s.status || s.status === 'FREE');

      if (!branchId || plans.length === 0 || shifts.length === 0 || freeSeats.length < students.length) {
        toast.error(tErrors('OPTIONS_INSUFFICIENT'), { id: 'group-manual-options-error' });
        return false;
      }

      const firstPlanQuery = (students[0]?.plan || '').toLowerCase();
      const selectedPlan = plans.find((p) => firstPlanQuery.includes(p.name.toLowerCase())) ?? plans[0];
      const planPriceMinor = Number(selectedPlan.priceMinor ?? selectedPlan.price_minor ?? 0);
      const usedSeatIds = new Set<string>();

      const members = students.map((st, idx) => {
        const shiftQuery = (st.shift || '').toLowerCase();
        const matchedShift = shifts.find((sh) => shiftQuery.includes(sh.name.toLowerCase())) ?? shifts[0];
        const seatCodeQuery = (st.seatPreference || '').toLowerCase();
        const matchedSeat =
          freeSeats.find(
            (s) => !usedSeatIds.has(s.id) && (s.seatCode || s.seat_code || '').toLowerCase() === seatCodeQuery,
          ) ?? freeSeats.find((s) => !usedSeatIds.has(s.id)) ?? freeSeats[idx];
        if (matchedSeat) usedSeatIds.add(matchedSeat.id);
        return {
          fullName: st.name.trim(),
          phone: st.phone.trim(),
          ...(st.email?.trim() ? { email: st.email.trim() } : {}),
          shiftId: matchedShift.id,
          seatId: matchedSeat.id,
        };
      });

      const coordinatorName = students[0]?.name.trim() ?? '';
      const coordinatorPhone = students[0]?.phone.trim() ?? '';
      if (!coordinatorName || !coordinatorPhone) {
        toast.error(tErrors('CREATE_FAILED'), { id: 'group-manual-error' });
        return false;
      }

      const created = await createBatchMutation
        .mutateAsync({
          branchId,
          groupName: confirmedBatchName,
          coordinatorName,
          coordinatorPhone,
          planId: selectedPlan.id,
          discountMinor: 0,
          amountPaidMinor: Math.max(1, planPriceMinor * members.length),
          paymentMode: (students[0]?.paymentMode || 'CASH').toUpperCase(),
          members,
        })
        .then(() => true)
        .catch(() => false);

      if (created) {
        toast.success(`Group admission registered successfully! Enrolled ${members.length} members.`, {
          id: 'group-manual-confirm',
        });
      }
      return created;
    },
    [admissionOptions, createBatchMutation, optionsQuery, tErrors],
  );

  const refreshBatches = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.batches(tenantScope) });
  }, [queryClient, tenantScope]);

  return {
    recentGroups,
    admissionOptions,
    submitManualBatch,
    refreshBatches,
    isLoading: batchesQuery.isPending || optionsQuery.isPending,
    isError: batchesQuery.isError || optionsQuery.isError,
    error: batchesQuery.isError ? tErrors('LOAD_FAILED') : optionsQuery.isError ? tErrors('OPTIONS_INSUFFICIENT') : null,
    isSubmitting: createBatchMutation.isPending,
  };
}
