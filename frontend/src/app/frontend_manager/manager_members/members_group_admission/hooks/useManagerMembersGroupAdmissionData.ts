'use client';

import {
  createManagerGroupAdmissionBatch,
  fetchManagerGroupAdmissionBatches,
  fetchManagerGroupAdmissionOptions,
  type GroupAdmissionOptionsPayload,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import type { RecentGroupAdmission } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_tables/ManagerMembersGroupAdmissionRecentGroupsTable';
import { loadStoredGroupAdmissions } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

/** Manages group admission batches, branch options, and idempotent batch creation. */
export function useManagerMembersGroupAdmissionData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [recentGroups, setRecentGroups] = useState<RecentGroupAdmission[]>([]);
  const [admissionOptions, setAdmissionOptions] = useState<GroupAdmissionOptionsPayload | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      setRecentGroups(loadStoredGroupAdmissions());
      return;
    }
    let active = true;
    void Promise.all([fetchManagerGroupAdmissionBatches(), fetchManagerGroupAdmissionOptions()])
      .then(([batches, options]) => {
        if (!active) return;
        setRecentGroups(batches);
        setAdmissionOptions(options);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Unable to load group admission data.', {
            id: 'group-admission-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const submitManualBatch = useCallback(
    async (confirmedBatchName: string, students: GroupStudentEntry[]): Promise<boolean> => {
      try {
        const opts = admissionOptions ?? (await fetchManagerGroupAdmissionOptions());
        const branchId = opts.branchId || opts.branches?.[0]?.id;
        const plans = opts.plans ?? [];
        const shifts = opts.shifts ?? [];
        const allSeats = opts.availableSeats ?? opts.seats ?? [];
        const freeSeats = allSeats.filter((s) => !s.status || s.status === 'FREE');

        if (!branchId || plans.length === 0 || shifts.length === 0 || freeSeats.length < students.length) {
          toast.error(
            `Insufficient branch options: need branch, plan, shift, and ${students.length} free seat(s).`,
            { id: 'group-manual-options-error' },
          );
          return false;
        }

        const firstPlanQuery = (students[0]?.plan || '').toLowerCase();
        const selectedPlan = plans.find((p) => firstPlanQuery.includes(p.name.toLowerCase())) ?? plans[0];
        const planPriceMinor = Number(selectedPlan.priceMinor ?? selectedPlan.price_minor ?? 100000) || 100000;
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
            shiftId: matchedShift.id,
            seatId: matchedSeat.id,
          };
        });

        await createManagerGroupAdmissionBatch(
          {
            branchId,
            groupName: confirmedBatchName,
            coordinatorName: students[0]?.name.trim() || 'Group Coordinator',
            coordinatorPhone: students[0]?.phone.trim() || '9876543210',
            planId: selectedPlan.id,
            discountMinor: 0,
            amountPaidMinor: planPriceMinor * members.length,
            paymentMode: (students[0]?.paymentMode || 'CASH').toUpperCase(),
            members,
          },
          createIdempotencyKey(),
        );

        const refreshed = await fetchManagerGroupAdmissionBatches();
        setRecentGroups(refreshed);
        toast.success(`Group admission registered successfully! Enrolled ${members.length} members.`, {
          id: 'group-manual-confirm',
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Group admission failed.', {
          id: 'group-manual-error',
        });
        return false;
      }
    },
    [admissionOptions],
  );

  return {
    isDemoMode,
    recentGroups,
    setRecentGroups,
    submitManualBatch,
  };
}
