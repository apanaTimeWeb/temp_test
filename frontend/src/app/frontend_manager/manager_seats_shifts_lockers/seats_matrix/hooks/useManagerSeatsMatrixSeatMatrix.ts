'use client';

import {
  allocateManagerMatrixSeat,
  createManagerMatrixSeat,
  fetchManagerSeatsMatrix,
  releaseManagerMatrixSeat,
  swapManagerMatrixSeats,
  updateManagerMatrixSeat,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import type { RegisteredStudentCandidate, SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { mapSeatForShiftTab } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: seats_matrix page -> this hook (TanStack Query v5) -> seats_matrix.api -> backend; reconciles seat mutations authoritatively. */

/** Owns seat-matrix server reads plus UI-only tab/date/selection state. */
export function useManagerSeatsMatrix(libraryId?: string) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const releaseKeyRef = useRef<string | null>(null);
  const allocateKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);
  const swapKeyRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(libraryId),
    queryFn: fetchManagerSeatsMatrix,
    placeholderData: keepPreviousData,
  });

  const seats = useMemo(() => query.data ?? [], [query.data]);
  const visible = useMemo(() => (activeTab === 'All' ? seats : seats.map((seat) => mapSeatForShiftTab(seat, activeTab))), [activeTab, seats]);
  const freeCount = useMemo(() => visible.filter((seat) => seat.status === 'free').length, [visible]);

  const resolveSeatUuid = useCallback(
    (seatIdOrCode: string) => {
      const target = seats.find((s) => s.id === seatIdOrCode || s.uuid === seatIdOrCode);
      return target?.uuid ?? seatIdOrCode;
    },
    [seats],
  );

  const reconcileSeatMatrix = async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.all });
  };

  const createMutation = useMutation({
    mutationFn: async (newSeat: SeatData) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const res = await createManagerMatrixSeat(
        {
          seatCode: newSeat.id,
          wing: newSeat.wing,
          status: newSeat.status === 'maintenance' ? 'MAINTENANCE' : 'FREE',
        },
        key,
      );
      if (!res.success) throw new Error(res.message || `Failed to create seat ${newSeat.id}`);
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; void reconcileSeatMatrix(); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to create seat ${vars.id}`, { id: `seat-create-error-${vars.id}` }); },
  });

  const releaseMutation = useMutation({
    mutationFn: async (seatIdOrCode: string) => {
      const resolvedUuid = resolveSeatUuid(seatIdOrCode);
      const key = releaseKeyRef.current ?? createIdempotencyKey();
      releaseKeyRef.current = key;
      const res = await releaseManagerMatrixSeat(resolvedUuid, key);
      if (!res.success) throw new Error(res.error || res.message || `Failed to release seat ${seatIdOrCode}`);
      return seatIdOrCode;
    },
    onSuccess: () => { releaseKeyRef.current = null; void reconcileSeatMatrix(); },
    onError: (err, seatId) => { toast.error(err instanceof Error ? err.message : `Failed to release seat ${seatId}`, { id: `seat-release-error-${seatId}` }); },
  });

  const allocateMutation = useMutation({
    mutationFn: async (vars: { seatId: string; memberId: string; shiftName?: string }) => {
      const resolvedSeatUuid = resolveSeatUuid(vars.seatId);
      const key = allocateKeyRef.current ?? createIdempotencyKey();
      allocateKeyRef.current = key;
      const res = await allocateManagerMatrixSeat(
        {
          seatId: resolvedSeatUuid,
          memberId: vars.memberId,
          ...(vars.shiftName ? { shiftName: vars.shiftName } : {}),
        },
        key,
      );
      if (!res.success) throw new Error(res.error || res.message || `Failed to allocate seat ${vars.seatId}`);
      return vars.seatId;
    },
    onSuccess: () => { allocateKeyRef.current = null; void reconcileSeatMatrix(); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to allocate seat ${vars.seatId}`, { id: `seat-alloc-error-${vars.seatId}` }); },
  });

  const updateSeatMutation = useMutation({
    mutationFn: async (vars: { seatId: string; updates: Partial<SeatData> }) => {
      const resolvedUuid = resolveSeatUuid(vars.seatId);
      const key = updateKeyRef.current ?? createIdempotencyKey();
      updateKeyRef.current = key;
      const payload: { status?: 'FREE' | 'MAINTENANCE'; wing?: string } = {};
      if (vars.updates.status === 'maintenance') payload.status = 'MAINTENANCE';
      else if (vars.updates.status === 'free') payload.status = 'FREE';
      if (vars.updates.wing) payload.wing = vars.updates.wing;
      const res = await updateManagerMatrixSeat(resolvedUuid, payload, key);
      if (!res.success) throw new Error(res.message || `Failed to update seat ${vars.seatId}`);
      return res.data;
    },
    onSuccess: () => { updateKeyRef.current = null; void reconcileSeatMatrix(); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to update seat ${vars.seatId}`, { id: `seat-update-error-${vars.seatId}` }); },
  });

  const swapMutation = useMutation({
    mutationFn: async (vars: { sourceSeatId: string; targetSeatId: string; reason?: string }) => {
      const sourceUuid = resolveSeatUuid(vars.sourceSeatId);
      const targetUuid = resolveSeatUuid(vars.targetSeatId);
      const key = swapKeyRef.current ?? createIdempotencyKey();
      swapKeyRef.current = key;
      const res = await swapManagerMatrixSeats(
        {
          sourceSeatId: sourceUuid,
          targetSeatId: targetUuid,
          ...(vars.reason ? { reason: vars.reason } : {}),
        },
        key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to swap seats');
      return res.data;
    },
    onSuccess: () => { swapKeyRef.current = null; void reconcileSeatMatrix(); },
    onError: (err) => { toast.error(err instanceof Error ? err.message : 'Failed to swap seats', { id: 'seat-swap-error' }); },
  });

  const addSeat = (newSeat: SeatData) => {
    createKeyRef.current = createIdempotencyKey();
    createMutation.mutate(newSeat);
  };

  const updateSeat = (seatId: string, updates: Partial<SeatData>) => {
    const existing = seats.find((s) => s.id === seatId || s.uuid === seatId);
    if (updates.status === 'free') {
      if (existing?.status === 'maintenance') {
        updateKeyRef.current = createIdempotencyKey();
        updateSeatMutation.mutate({ seatId, updates: { status: 'free' } });
      } else {
        releaseKeyRef.current = createIdempotencyKey();
        releaseMutation.mutate(seatId);
      }
      return;
    }
    if (updates.status === 'occupied' && updates.student) {
      const cachedCandidates = queryClient.getQueryData<RegisteredStudentCandidate[]>(
        MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates(libraryId),
      ) ?? [];
      const matched = cachedCandidates.find(
        (c) =>
          c.id === updates.memberId ||
          (updates.smartId && c.smartId === updates.smartId) ||
          c.name === updates.student,
      );
      const resolvedMemberId = updates.memberId || matched?.id || '';
      if (!resolvedMemberId) {
        toast.error('Please select a registered student from the list to allocate a seat.', { id: 'seat-alloc-member-missing' });
        return;
      }
      allocateKeyRef.current = createIdempotencyKey();
      allocateMutation.mutate({
        seatId,
        memberId: resolvedMemberId,
        shiftName: updates.shift,
      });
      return;
    }
    if (updates.status === 'maintenance' || updates.wing) {
      updateKeyRef.current = createIdempotencyKey();
      updateSeatMutation.mutate({ seatId, updates });
    }
  };

  const swapSeats = async (sourceSeatId: string, targetSeatId: string, reason?: string): Promise<boolean> => {
    swapKeyRef.current = createIdempotencyKey();
    return swapMutation.mutateAsync({ sourceSeatId, targetSeatId, reason }).then(() => true).catch(() => false);
  };

  return { ...query, visible, freeCount, activeTab, setActiveTab, selectedSeat, setSelectedSeat, updateSeat, addSeat, swapSeats };
}
