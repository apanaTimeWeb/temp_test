'use client';

import {
  allocateManagerMatrixSeat,
  createManagerMatrixSeat,
  releaseManagerMatrixSeat,
  swapManagerMatrixSeats,
  updateManagerMatrixSeat,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  nextMatrixIdempotencyKey,
  resolveMatrixErrorKey,
  SeatsMatrixApiError,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: useManagerSeatsMatrix -> retry-safe fp Idempotency-Key mutations -> seats_matrix.api -> backend. */
export function useManagerSeatsMatrixMutations(
  resolveSeatUuid: (seatIdOrCode: string) => string,
  onReconcile: () => Promise<void>,
) {
  const tErrors = useTranslations('manager.manager_seat_matrix.errors');
  const releaseKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const allocateKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const swapKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const showErr = (err: unknown, id: string) => {
    const e = err instanceof SeatsMatrixApiError ? err : undefined;
    const fallback = tErrors(resolveMatrixErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, fallback), { id });
  };

  const createMutation = useMutation({
    mutationFn: async (newSeat: SeatData) => {
      const status = newSeat.status === 'broken' ? 'BROKEN' : newSeat.status === 'maintenance' ? 'MAINTENANCE' : 'FREE';
      const body = {
        seatCode: newSeat.id,
        ...(newSeat.wing ? { wing: newSeat.wing } : {}),
        status: status as 'FREE' | 'MAINTENANCE' | 'BROKEN',
        ...(typeof newSeat.socketAvailable === 'boolean' ? { socketAvailable: newSeat.socketAvailable } : {}),
      };
      const res = await createManagerMatrixSeat(body, nextMatrixIdempotencyKey(createKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Seat create failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SeatsMatrixApiError(res.message || 'Seat create failed', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; void onReconcile(); },
    onError: (err, vars) => showErr(err, `seat-create-error-${vars.id}`),
  });

  const releaseMutation = useMutation({
    mutationFn: async (seatIdOrCode: string) => {
      const res = await releaseManagerMatrixSeat(resolveSeatUuid(seatIdOrCode), nextMatrixIdempotencyKey(releaseKeyRef, seatIdOrCode, createIdempotencyKey));
      if (!res.success) {
        logger.warn('Seat release failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SeatsMatrixApiError(res.message || 'Seat release failed', res.statusCode, res.errorCode);
      }
      return seatIdOrCode;
    },
    onSuccess: () => { releaseKeyRef.current = null; void onReconcile(); },
    onError: (err, seatId) => showErr(err, `seat-release-error-${seatId}`),
  });

  const allocateMutation = useMutation({
    mutationFn: async (vars: { seatId: string; memberId: string; shiftId?: string; shiftName?: string }) => {
      const body = {
        seatId: resolveSeatUuid(vars.seatId),
        memberId: vars.memberId,
        ...(vars.shiftId ? { shiftId: vars.shiftId } : vars.shiftName ? { shiftName: vars.shiftName } : {}),
      };
      const res = await allocateManagerMatrixSeat(body, nextMatrixIdempotencyKey(allocateKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Seat allocate failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SeatsMatrixApiError(res.message || 'Seat allocate failed', res.statusCode, res.errorCode);
      }
      return vars.seatId;
    },
    onSuccess: () => { allocateKeyRef.current = null; void onReconcile(); },
    onError: (err, vars) => showErr(err, `seat-alloc-error-${vars.seatId}`),
  });

  const updateSeatMutation = useMutation({
    mutationFn: async (vars: { seatId: string; updates: Partial<SeatData> }) => {
      const payload: { status?: 'FREE' | 'MAINTENANCE' | 'BROKEN'; wing?: string; socketAvailable?: boolean; maintenanceNote?: string } = {};
      if (vars.updates.status === 'broken') payload.status = 'BROKEN';
      else if (vars.updates.status === 'maintenance') payload.status = 'MAINTENANCE';
      else if (vars.updates.status === 'free') payload.status = 'FREE';
      if (vars.updates.wing !== undefined) payload.wing = vars.updates.wing;
      if (typeof vars.updates.socketAvailable === 'boolean') payload.socketAvailable = vars.updates.socketAvailable;
      if (vars.updates.maintenanceNote !== undefined) payload.maintenanceNote = vars.updates.maintenanceNote;
      const res = await updateManagerMatrixSeat(
        resolveSeatUuid(vars.seatId),
        payload,
        nextMatrixIdempotencyKey(updateKeyRef, JSON.stringify({ id: vars.seatId, ...payload }), createIdempotencyKey),
      );
      if (!res.success) {
        logger.warn('Seat update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SeatsMatrixApiError(res.message || 'Seat update failed', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => { updateKeyRef.current = null; void onReconcile(); },
    onError: (err, vars) => showErr(err, `seat-update-error-${vars.seatId}`),
  });

  const swapMutation = useMutation({
    mutationFn: async (vars: { sourceSeatId: string; targetSeatId: string; reason?: string }) => {
      const body = { sourceSeatId: resolveSeatUuid(vars.sourceSeatId), targetSeatId: resolveSeatUuid(vars.targetSeatId), ...(vars.reason ? { reason: vars.reason } : {}) };
      const res = await swapManagerMatrixSeats(body, nextMatrixIdempotencyKey(swapKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Seat swap failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SeatsMatrixApiError(res.message || 'Seat swap failed', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => { swapKeyRef.current = null; void onReconcile(); },
    onError: (err) => showErr(err, 'seat-swap-error'),
  });

  return { createMutation, releaseMutation, allocateMutation, updateSeatMutation, swapMutation };
}
