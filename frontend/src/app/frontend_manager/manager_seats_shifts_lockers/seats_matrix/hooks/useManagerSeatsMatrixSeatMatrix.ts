'use client';

import {
  allocateManagerMatrixSeat,
  fetchManagerSeatsMatrix,
  releaseManagerMatrixSeat,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  buildSwappedSeatOverride,
  mapSeatForShiftTab,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Feature-owned inputs/state -> hook result for its caller; no backend/API flow is inferred without source evidence. */

/** Owns seat-matrix server reads plus UI-only tab/date/selection state. */
export function useManagerSeatsMatrix() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const [overrides, setOverrides] = useState<Record<string, Partial<SeatData>>>({});
  const [addedSeats, setAddedSeats] = useState<SeatData[]>([]);
  const query = useQuery({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix, queryFn: fetchManagerSeatsMatrix });
  const rawSeats = query.data ?? [];
  const allSeats = useMemo(() => [...rawSeats, ...addedSeats], [rawSeats, addedSeats]);
  const seats = useMemo(() => allSeats.map((s) => ({ ...s, ...(overrides[s.id] ?? {}) })), [allSeats, overrides]);
  const visible = useMemo(() => {
    if (activeTab === 'All') return seats;
    return seats.map((seat) => mapSeatForShiftTab(seat, activeTab));
  }, [activeTab, seats]);
  const freeCount = useMemo(() => visible.filter((seat) => seat.status === 'free').length, [visible]);

  const addSeat = (newSeat: SeatData) => {
    setAddedSeats((prev) => [...prev, newSeat]);
  };

  const reconcileSeatMatrix = async (seatId: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[seatId];
      return next;
    });
    await queryClient.invalidateQueries({ queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix });
  };

  const updateSeat = (seatId: string, updates: Partial<SeatData>) => {
    if (!isFrontendDemoModeEnabled()) {
      if (updates.status === 'free') {
        void releaseManagerMatrixSeat(seatId)
          .then((res) => {
            if (!res.success) {
              toast.error(res.error || `Failed to release seat ${seatId}`, { id: `seat-release-error-${seatId}` });
              return;
            }
            return reconcileSeatMatrix(seatId);
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : `Failed to release seat ${seatId}`, { id: `seat-release-error-${seatId}` });
          });
      } else if (updates.status === 'occupied' && updates.student) {
        const target = allSeats.find((s) => s.id === seatId);
        void allocateManagerMatrixSeat({
          branchId: String((target as { branchId?: string } | undefined)?.branchId || '00000000-0000-4000-8000-000000000020'),
          seatId,
          memberId: String(updates.smartId || seatId),
          shiftId: String((target as { shiftId?: string } | undefined)?.shiftId || seatId),
        })
          .then((res) => {
            if (!res.success) {
              toast.error(res.error || `Failed to allocate seat ${seatId}`, { id: `seat-alloc-error-${seatId}` });
              return;
            }
            return reconcileSeatMatrix(seatId);
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : `Failed to allocate seat ${seatId}`, { id: `seat-alloc-error-${seatId}` });
          });
      }
    }
    setOverrides((prev) => ({ ...prev, [seatId]: { ...(prev[seatId] ?? {}), ...updates } }));
    if (selectedSeat && selectedSeat.id === seatId) {
      setSelectedSeat((prev) => (prev ? { ...prev, ...updates } : null));
    }
  };

  const swapSeats = (sourceSeatId: string, targetSeatId: string): boolean => {
    const source = allSeats.find((s) => s.id === sourceSeatId) ?? visible.find((s) => s.id === sourceSeatId);
    const target = allSeats.find((s) => s.id === targetSeatId) ?? visible.find((s) => s.id === targetSeatId);
    if (!source || !target) return false;

    const sourceCurrent = { ...source, ...(overrides[sourceSeatId] ?? {}) };
    const targetCurrent = { ...target, ...(overrides[targetSeatId] ?? {}) };
    const sourceSwap = buildSwappedSeatOverride(sourceCurrent);
    const targetSwap = buildSwappedSeatOverride(targetCurrent);

    setOverrides((prev) => ({
      ...prev,
      [sourceSeatId]: { ...(prev[sourceSeatId] ?? {}), ...targetSwap },
      [targetSeatId]: { ...(prev[targetSeatId] ?? {}), ...sourceSwap },
    }));

    if (selectedSeat && selectedSeat.id === sourceSeatId) {
      setSelectedSeat({ ...sourceCurrent, ...targetSwap });
    }
    return true;
  };

  return { ...query, visible, freeCount, activeTab, setActiveTab, selectedSeat, setSelectedSeat, updateSeat, addSeat, swapSeats };
}
