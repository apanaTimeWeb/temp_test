'use client';

import {
  fetchManagerSeatMatrixShifts,
  fetchManagerSeatsMatrix,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import {
  MANAGER_SEATS_MATRIX_QUERY_KEYS,
  type SeatMatrixQueryScope,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import { useManagerSeatsMatrixMutations } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/hooks/useManagerSeatsMatrixMutations';
import type { RegisteredStudentCandidate, SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  mapSeatForShiftTab,
  matchesSeatShift,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { getCurrentUser } from '@/lib/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: seats_matrix page -> this hook (TanStack Query v5) -> seats_matrix.api -> backend (<= 150L). */

export function useManagerSeatsMatrix(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_seat_matrix.errors');
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);

  const session = useMemo<SeatMatrixQueryScope>(() => {
    const user = getCurrentUser('manager');
    return { libraryId: libraryId ?? user?.libraryId ?? undefined, branchId: user?.branchId ?? undefined, userId: user?.id ?? undefined };
  }, [libraryId]);

  const query = useQuery({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(session), queryFn: fetchManagerSeatsMatrix });
  const shiftsQuery = useQuery({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.shifts(session), queryFn: fetchManagerSeatMatrixShifts, staleTime: 60_000 });

  const seats = useMemo(() => query.data ?? [], [query.data]);
  const branchShifts = useMemo(() => shiftsQuery.data ?? [], [shiftsQuery.data]);
  const visible = useMemo(
    () => (activeTab === 'All' ? seats : seats.filter((s) => matchesSeatShift(s, activeTab)).map((s) => mapSeatForShiftTab(s, activeTab))),
    [activeTab, seats],
  );
  const freeCount = useMemo(() => visible.filter((s) => s.status === 'free').length, [visible]);

  const resolveSeatUuid = useCallback(
    (idOrCode: string) => seats.find((s) => s.id === idOrCode || s.uuid === idOrCode)?.uuid ?? idOrCode,
    [seats],
  );
  const reconcileSeatMatrix = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.all });
  }, [queryClient]);

  const { createMutation, releaseMutation, allocateMutation, updateSeatMutation, swapMutation } =
    useManagerSeatsMatrixMutations(resolveSeatUuid, reconcileSeatMatrix);

  const addSeat = async (newSeat: SeatData): Promise<boolean> => {
    if (createMutation.isPending) return false;
    try { await createMutation.mutateAsync(newSeat); return true; } catch { return false; }
  };

  const updateSeat = async (seatId: string, updates: Partial<SeatData>): Promise<boolean> => {
    const existing = seats.find((s) => s.id === seatId || s.uuid === seatId);
    try {
      if (updates.status === 'free') {
        if (existing?.status === 'maintenance' || existing?.status === 'broken') {
          if (updateSeatMutation.isPending) return false;
          await updateSeatMutation.mutateAsync({ seatId, updates: { status: 'free' } });
        } else {
          if (releaseMutation.isPending) return false;
          await releaseMutation.mutateAsync(seatId);
        }
        return true;
      }
      if (updates.status === 'occupied' && updates.student) {
        if (allocateMutation.isPending) return false;
        const cached = queryClient.getQueryData<RegisteredStudentCandidate[]>(MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates(session)) ?? [];
        const matched = cached.find((c) => c.id === updates.memberId || (updates.smartId && c.smartId === updates.smartId) || c.name === updates.student);
        const memberId = updates.memberId || matched?.id || '';
        if (!memberId) {
          toast.error(tErrors('SELECT_REGISTERED_STUDENT'), { id: 'seat-alloc-member-missing' });
          return false;
        }
        const matchedShift = updates.shiftId
          ? branchShifts.find((sh) => sh.id === updates.shiftId)
          : updates.shift
            ? branchShifts.find((sh) => sh.name.toLowerCase() === updates.shift?.trim().toLowerCase())
            : undefined;
        await allocateMutation.mutateAsync({ seatId, memberId, shiftId: updates.shiftId ?? matchedShift?.id, shiftName: matchedShift ? undefined : updates.shift });
        return true;
      }
      if (updates.status === 'maintenance' || updates.status === 'broken' || updates.wing !== undefined || updates.maintenanceNote !== undefined || typeof updates.socketAvailable === 'boolean') {
        if (updateSeatMutation.isPending) return false;
        await updateSeatMutation.mutateAsync({ seatId, updates });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  /** Propagates real server errors (409/403) instead of swallowing them to `false`. */
  const swapSeats = async (sourceSeatId: string, targetSeatId: string, reason?: string): Promise<boolean> => {
    if (swapMutation.isPending) return false;
    await swapMutation.mutateAsync({ sourceSeatId, targetSeatId, reason });
    return true;
  };

  return { ...query, seats, visible, branchShifts, freeCount, session, activeTab, setActiveTab, selectedSeat, setSelectedSeat, updateSeat, addSeat, swapSeats };
}
