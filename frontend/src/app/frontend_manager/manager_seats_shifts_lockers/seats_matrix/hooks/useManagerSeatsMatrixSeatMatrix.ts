'use client';

import {
  fetchManagerSeatMatrixShifts,
  fetchManagerSeatsMatrix,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import { useManagerSeatsMatrixMutations } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/hooks/useManagerSeatsMatrixMutations';
import type { RegisteredStudentCandidate, SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  mapSeatForShiftTab,
  matchesSeatShift,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: seats_matrix page -> this hook (TanStack Query v5) -> seats_matrix.api -> backend; reconciles seat mutations authoritatively. */

/** Owns seat-matrix server reads plus UI-only tab/date/selection state. */
export function useManagerSeatsMatrix(libraryId?: string) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);

  const query = useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(libraryId),
    queryFn: fetchManagerSeatsMatrix,
  });

  const shiftsQuery = useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.shifts(libraryId),
    queryFn: fetchManagerSeatMatrixShifts,
    staleTime: 60_000,
  });

  const seats = useMemo(() => query.data ?? [], [query.data]);
  const branchShifts = useMemo(() => shiftsQuery.data ?? [], [shiftsQuery.data]);
  const visible = useMemo(
    () =>
      activeTab === 'All'
        ? seats
        : seats
            .filter((seat) => matchesSeatShift(seat, activeTab))
            .map((seat) => mapSeatForShiftTab(seat, activeTab)),
    [activeTab, seats],
  );
  const freeCount = useMemo(() => visible.filter((seat) => seat.status === 'free').length, [visible]);

  const resolveSeatUuid = useCallback(
    (seatIdOrCode: string) => {
      const target = seats.find((s) => s.id === seatIdOrCode || s.uuid === seatIdOrCode);
      return target?.uuid ?? seatIdOrCode;
    },
    [seats],
  );

  const reconcileSeatMatrix = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.all });
  }, [queryClient]);

  const { createMutation, releaseMutation, allocateMutation, updateSeatMutation, swapMutation } =
    useManagerSeatsMatrixMutations(resolveSeatUuid, reconcileSeatMatrix);

  const addSeat = (newSeat: SeatData) => {
    if (createMutation.isPending) return;
    createMutation.mutate(newSeat);
  };

  const updateSeat = (seatId: string, updates: Partial<SeatData>) => {
    const existing = seats.find((s) => s.id === seatId || s.uuid === seatId);
    if (updates.status === 'free') {
      if (existing?.status === 'maintenance') {
        if (updateSeatMutation.isPending) return;
        updateSeatMutation.mutate({ seatId, updates: { status: 'free' } });
      } else {
        if (releaseMutation.isPending) return;
        releaseMutation.mutate(seatId);
      }
      return;
    }
    if (updates.status === 'occupied' && updates.student) {
      if (allocateMutation.isPending) return;
      const cachedCandidates = queryClient.getQueryData<RegisteredStudentCandidate[]>(
        MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates(libraryId),
      ) ?? [];
      const matched = cachedCandidates.find(
        (c) => c.id === updates.memberId || (updates.smartId && c.smartId === updates.smartId) || c.name === updates.student,
      );
      const resolvedMemberId = updates.memberId || matched?.id || '';
      if (!resolvedMemberId) {
        toast.error('Please select a registered student from the list to allocate a seat.', { id: 'seat-alloc-member-missing' });
        return;
      }
      allocateMutation.mutate({ seatId, memberId: resolvedMemberId, shiftName: updates.shift });
      return;
    }
    if (updates.status === 'maintenance' || updates.wing) {
      if (updateSeatMutation.isPending) return;
      updateSeatMutation.mutate({ seatId, updates });
    }
  };

  const swapSeats = async (sourceSeatId: string, targetSeatId: string, reason?: string): Promise<boolean> => {
    if (swapMutation.isPending) return false;
    return swapMutation.mutateAsync({ sourceSeatId, targetSeatId, reason }).then(() => true).catch(() => false);
  };

  return { ...query, visible, branchShifts, freeCount, activeTab, setActiveTab, selectedSeat, setSelectedSeat, updateSeat, addSeat, swapSeats };
}
