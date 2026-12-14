'use client';

import { allocateManagerMatrixSeat, fetchManagerSeatsMatrix, releaseManagerMatrixSeat } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { buildSwappedSeatOverride, mapSeatForShiftTab } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: seats_matrix page -> this hook (TanStack Query v5) -> seats_matrix.api -> backend; reconciles seat mutations authoritatively. */

/** Owns seat-matrix server reads plus UI-only tab/date/selection state. */
export function useManagerSeatsMatrix(libraryId?: string) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const [overrides, setOverrides] = useState<Record<string, Partial<SeatData>>>({});
  const [addedSeats, setAddedSeats] = useState<SeatData[]>([]);
  const releaseKeyRef = useRef<string | null>(null);
  const allocateKeyRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(libraryId),
    queryFn: fetchManagerSeatsMatrix,
    placeholderData: keepPreviousData,
  });

  const rawSeats = query.data ?? [];
  const allSeats = useMemo(() => [...rawSeats, ...addedSeats], [rawSeats, addedSeats]);
  const seats = useMemo(() => allSeats.map((s) => ({ ...s, ...(overrides[s.id] ?? {}) })), [allSeats, overrides]);
  const visible = useMemo(() => (activeTab === 'All' ? seats : seats.map((seat) => mapSeatForShiftTab(seat, activeTab))), [activeTab, seats]);
  const freeCount = useMemo(() => visible.filter((seat) => seat.status === 'free').length, [visible]);

  const addSeat = (newSeat: SeatData) => { setAddedSeats((prev) => [...prev, newSeat]); };

  const reconcileSeatMatrix = async (seatId: string) => {
    setOverrides((prev) => { const next = { ...prev }; delete next[seatId]; return next; });
    await queryClient.invalidateQueries({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.all });
  };

  const releaseMutation = useMutation({
    mutationFn: async (seatId: string) => {
      const key = releaseKeyRef.current ?? createIdempotencyKey();
      releaseKeyRef.current = key;
      const res = await releaseManagerMatrixSeat(seatId, key);
      if (!res.success) throw new Error(res.error || res.message || `Failed to release seat ${seatId}`);
      return seatId;
    },
    onSuccess: (seatId) => { releaseKeyRef.current = null; void reconcileSeatMatrix(seatId); },
    onError: (err, seatId) => { toast.error(err instanceof Error ? err.message : `Failed to release seat ${seatId}`, { id: `seat-release-error-${seatId}` }); },
  });

  const allocateMutation = useMutation({
    mutationFn: async (vars: { seatId: string; branchId?: string; memberId: string; shiftId: string }) => {
      const key = allocateKeyRef.current ?? createIdempotencyKey();
      allocateKeyRef.current = key;
      const res = await allocateManagerMatrixSeat({ ...(vars.branchId ? { branchId: vars.branchId } : {}), seatId: vars.seatId, memberId: vars.memberId, shiftId: vars.shiftId }, key);
      if (!res.success) throw new Error(res.error || res.message || `Failed to allocate seat ${vars.seatId}`);
      return vars.seatId;
    },
    onSuccess: (seatId) => { allocateKeyRef.current = null; void reconcileSeatMatrix(seatId); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to allocate seat ${vars.seatId}`, { id: `seat-alloc-error-${vars.seatId}` }); },
  });

  const updateSeat = (seatId: string, updates: Partial<SeatData>) => {
    if (updates.status === 'free') {
      releaseKeyRef.current = createIdempotencyKey();
      releaseMutation.mutate(seatId);
      return;
    }
    if (updates.status === 'occupied' && updates.student) {
      const target = allSeats.find((s) => s.id === seatId);
      const branchId = (target as { branchId?: string } | undefined)?.branchId ?? libraryId;
      allocateKeyRef.current = createIdempotencyKey();
      allocateMutation.mutate({ seatId, branchId, memberId: String(updates.smartId || seatId), shiftId: String((target as { shiftId?: string } | undefined)?.shiftId || seatId) });
      return;
    }
    setOverrides((prev) => ({ ...prev, [seatId]: { ...(prev[seatId] ?? {}), ...updates } }));
    if (selectedSeat && selectedSeat.id === seatId) setSelectedSeat((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const swapSeats = (sourceSeatId: string, targetSeatId: string): boolean => {
    const source = allSeats.find((s) => s.id === sourceSeatId) ?? visible.find((s) => s.id === sourceSeatId);
    const target = allSeats.find((s) => s.id === targetSeatId) ?? visible.find((s) => s.id === targetSeatId);
    if (!source || !target) return false;
    const sourceCurrent = { ...source, ...(overrides[sourceSeatId] ?? {}) };
    const targetCurrent = { ...target, ...(overrides[targetSeatId] ?? {}) };
    const sourceSwap = buildSwappedSeatOverride(sourceCurrent);
    const targetSwap = buildSwappedSeatOverride(targetCurrent);
    setOverrides((prev) => ({ ...prev, [sourceSeatId]: { ...(prev[sourceSeatId] ?? {}), ...targetSwap }, [targetSeatId]: { ...(prev[targetSeatId] ?? {}), ...sourceSwap } }));
    if (selectedSeat && selectedSeat.id === sourceSeatId) setSelectedSeat({ ...sourceCurrent, ...targetSwap });
    return true;
  };

  return { ...query, visible, freeCount, activeTab, setActiveTab, selectedSeat, setSelectedSeat, updateSeat, addSeat, swapSeats };
}
