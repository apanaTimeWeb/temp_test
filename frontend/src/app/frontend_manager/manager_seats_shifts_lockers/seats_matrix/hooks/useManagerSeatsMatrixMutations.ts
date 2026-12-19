'use client';

import {
  allocateManagerMatrixSeat,
  createManagerMatrixSeat,
  releaseManagerMatrixSeat,
  swapManagerMatrixSeats,
  updateManagerMatrixSeat,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: useManagerSeatsMatrix -> retry-safe Idempotency-Key mutations -> seats_matrix.api -> backend. */
export function useManagerSeatsMatrixMutations(
  resolveSeatUuid: (seatIdOrCode: string) => string,
  onReconcile: () => Promise<void>,
) {
  const releaseKeyRef = useRef<string | null>(null);
  const allocateKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);
  const swapKeyRef = useRef<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async (newSeat: SeatData) => {
      const key = (createKeyRef.current ??= createIdempotencyKey());
      const res = await createManagerMatrixSeat(
        { seatCode: newSeat.id, wing: newSeat.wing, status: newSeat.status === 'maintenance' ? 'MAINTENANCE' : 'FREE' },
        key,
      );
      if (!res.success) {
        logger.warn('Seat create failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error(`Failed to create seat ${newSeat.id}`);
      }
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; void onReconcile(); },
    onError: (_err, vars) => {
      toast.error(`Failed to create seat ${vars.id}. Please try again.`, { id: `seat-create-error-${vars.id}` });
    },
  });

  const releaseMutation = useMutation({
    mutationFn: async (seatIdOrCode: string) => {
      const key = (releaseKeyRef.current ??= createIdempotencyKey());
      const res = await releaseManagerMatrixSeat(resolveSeatUuid(seatIdOrCode), key);
      if (!res.success) {
        logger.warn('Seat release failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error(`Failed to release seat ${seatIdOrCode}`);
      }
      return seatIdOrCode;
    },
    onSuccess: () => { releaseKeyRef.current = null; void onReconcile(); },
    onError: (_err, seatId) => {
      toast.error(`Failed to release seat ${seatId}. Please try again.`, { id: `seat-release-error-${seatId}` });
    },
  });

  const allocateMutation = useMutation({
    mutationFn: async (vars: { seatId: string; memberId: string; shiftName?: string }) => {
      const key = (allocateKeyRef.current ??= createIdempotencyKey());
      const res = await allocateManagerMatrixSeat(
        { seatId: resolveSeatUuid(vars.seatId), memberId: vars.memberId, ...(vars.shiftName ? { shiftName: vars.shiftName } : {}) },
        key,
      );
      if (!res.success) {
        logger.warn('Seat allocate failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error(`Failed to allocate seat ${vars.seatId}`);
      }
      return vars.seatId;
    },
    onSuccess: () => { allocateKeyRef.current = null; void onReconcile(); },
    onError: (_err, vars) => {
      toast.error(`Failed to allocate seat ${vars.seatId}. Please try again.`, { id: `seat-alloc-error-${vars.seatId}` });
    },
  });

  const updateSeatMutation = useMutation({
    mutationFn: async (vars: { seatId: string; updates: Partial<SeatData> }) => {
      const key = (updateKeyRef.current ??= createIdempotencyKey());
      const payload: { status?: 'FREE' | 'MAINTENANCE'; wing?: string } = {};
      if (vars.updates.status === 'maintenance') payload.status = 'MAINTENANCE';
      else if (vars.updates.status === 'free') payload.status = 'FREE';
      if (vars.updates.wing) payload.wing = vars.updates.wing;
      const res = await updateManagerMatrixSeat(resolveSeatUuid(vars.seatId), payload, key);
      if (!res.success) {
        logger.warn('Seat update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error(`Failed to update seat ${vars.seatId}`);
      }
      return res.data;
    },
    onSuccess: () => { updateKeyRef.current = null; void onReconcile(); },
    onError: (_err, vars) => {
      toast.error(`Failed to update seat ${vars.seatId}. Please try again.`, { id: `seat-update-error-${vars.seatId}` });
    },
  });

  const swapMutation = useMutation({
    mutationFn: async (vars: { sourceSeatId: string; targetSeatId: string; reason?: string }) => {
      const key = (swapKeyRef.current ??= createIdempotencyKey());
      const res = await swapManagerMatrixSeats(
        { sourceSeatId: resolveSeatUuid(vars.sourceSeatId), targetSeatId: resolveSeatUuid(vars.targetSeatId), ...(vars.reason ? { reason: vars.reason } : {}) },
        key,
      );
      if (!res.success) {
        logger.warn('Seat swap failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to swap seats');
      }
      return res.data;
    },
    onSuccess: () => { swapKeyRef.current = null; void onReconcile(); },
    onError: () => {
      toast.error('Failed to swap seats. Please try again.', { id: 'seat-swap-error' });
    },
  });

  return { createMutation, releaseMutation, allocateMutation, updateSeatMutation, swapMutation };
}
