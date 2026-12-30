'use client';
// RESPONSIBILITY: Seat status, shift update, and bounded bulk seat generation mutations.

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  bulkCreateAdminMatrixSeats,
  updateAdminMatrixSeatShift,
  updateAdminSeatMatrixStatus,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import { ADMIN_SEATS_MATRIX_UUID_PATTERN } from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;
const resolveKey = (ref: { current: FingerprintedKey }, sig: string) =>
  ref.current?.sig === sig ? ref.current.key : (ref.current = { sig, key: createIdempotencyKey() }).key;

export function useAdminSeatsMatrixStatusMutations() {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const queryClient = useQueryClient();
  const errorMessages = {
    network: t('errorNetwork'),
    timeout: t('errorTimeout'),
    quotaExceeded: t('errorQuotaLimitExceeded'),
    subscriptionSuspended: t('errorSubscriptionSuspended'),
    subscriptionExpired: t('errorSubscriptionExpired'),
    generic: t('errorGeneric'),
  };
  const statusKeyRef = useRef<FingerprintedKey>(null);
  const shiftKeyRef = useRef<FingerprintedKey>(null);
  const [isBulkGenerating, setIsBulkGenerating] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);

  const invalidateSeatPeers = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'seats', 'management'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'shifts', 'gap'] });
    void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ uuid, status, idempotencyKey }: { uuid: string; status: string; idempotencyKey: string }) =>
      updateAdminSeatMatrixStatus(uuid, status, idempotencyKey),
    onSuccess: () => { statusKeyRef.current = null; invalidateSeatPeers(); },
  });
  const shiftMutation = useMutation({
    mutationFn: ({ uuid, shiftName, idempotencyKey }: { uuid: string; shiftName: string; idempotencyKey: string }) =>
      updateAdminMatrixSeatShift(uuid, { shiftName }, idempotencyKey),
    onSuccess: () => { shiftKeyRef.current = null; invalidateSeatPeers(); },
  });

  const toggleMaintenance = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    targetStatus: 'maintenance' | 'free',
    onDone: () => void,
  ) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error(t('toastStatusSeatIdMissing'), { id: 'admin-seat-matrix-status-error' });
      return;
    }
    const status = targetStatus === 'maintenance' ? 'MAINTENANCE' : 'FREE';
    const idempotencyKey = resolveKey(statusKeyRef, JSON.stringify({ op: 'STATUS', uuid: selectedSeat.uuid, status }));
    statusMutation.mutate({ uuid: selectedSeat.uuid, status, idempotencyKey }, {
      onSuccess: () => {
        if (targetStatus === 'maintenance') toast.info(t('toastMaintenanceStarted', { id: selectedSeat.id }), { id: 'admin-seat-matrix-maint' });
        else toast.success(t('toastMaintenanceResolved', { id: selectedSeat.id }), { id: 'admin-seat-matrix-maint' });
        onDone();
      },
      onError: (err) => toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-status-error' }),
    });
  };

  const quickShiftChange = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    nextShift: string,
    onUpdated: (s: AdminSeatMatrixSeatMatrixViewModel) => void,
  ) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error(t('toastShiftSeatIdMissing'), { id: 'admin-seat-matrix-shift-error' });
      return;
    }
    const idempotencyKey = resolveKey(shiftKeyRef, JSON.stringify({ op: 'SHIFT', uuid: selectedSeat.uuid, shiftName: nextShift }));
    shiftMutation.mutate({ uuid: selectedSeat.uuid, shiftName: nextShift, idempotencyKey }, {
      onSuccess: () => {
        toast.success(t('toastShiftUpdated', { id: selectedSeat.id, shift: nextShift }), { id: 'admin-seat-matrix-shift-update' });
        onUpdated({ ...selectedSeat, shift: nextShift });
      },
      onError: (err) => toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-shift-error' }),
    });
  };

  const bulkGenerateSeats = async (
    newSeats: AdminSeatMatrixSeatMatrixViewModel[],
    targetBranchId: string | undefined,
  ): Promise<{ okCount: number; failedCount: number }> => {
    if (!targetBranchId) {
      toast.error(t('toastBulkBranchRequired'), { id: 'admin-seat-matrix-bulk-error' });
      return { okCount: 0, failedCount: newSeats.length };
    }
    if (isBulkGenerating || newSeats.length === 0) return { okCount: 0, failedCount: 0 };
    setIsBulkGenerating(true);
    setBulkProgress({ done: 0, total: newSeats.length });
    try {
      const firstId = String(newSeats[0]?.id ?? '').trim();
      const firstMatch = /^([^0-9]*)([0-9]+)$/.exec(firstId);
      const lastMatch = /^([^0-9]*)([0-9]+)$/.exec(String(newSeats[newSeats.length - 1]?.id ?? '').trim());
      const prefix = firstMatch ? (firstMatch[1] ?? '') : '';
      const startNumber = firstMatch ? Number(firstMatch[2]) : 1;
      const endNumber = lastMatch ? Number(lastMatch[2]) : startNumber + newSeats.length - 1;
      const padWidth = prefix ? 2 : 1;
      const status = newSeats[0]?.status === 'maintenance' ? 'MAINTENANCE' : 'FREE';
      const result = await bulkCreateAdminMatrixSeats(
        { branchId: targetBranchId, prefix, startNumber, endNumber, padWidth, status, zoneLabel: 'Standard' },
        createIdempotencyKey(),
      );
      setBulkProgress({ done: newSeats.length, total: newSeats.length });
      invalidateSeatPeers();
      if (result.totalCreated > 0) {
        toast.success(t('toastBulkCreated', { count: result.totalCreated }), { id: 'admin-seat-matrix-bulk-success' });
      }
      if (result.skippedCodes.length > 0 && result.totalCreated === 0) {
        toast.info(`All ${result.skippedCodes.length} seat(s) already exist.`, { id: 'admin-seat-matrix-bulk-skipped' });
      }
      return { okCount: result.totalCreated, failedCount: 0 };
    } catch (err) {
      toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-bulk-error' });
      return { okCount: 0, failedCount: newSeats.length };
    } finally {
      setIsBulkGenerating(false);
      setBulkProgress(null);
    }
  };

  return {
    toggleMaintenance,
    quickShiftChange,
    bulkGenerateSeats,
    isBulkGenerating,
    bulkProgress,
    isStatusMutating: statusMutation.isPending || shiftMutation.isPending || isBulkGenerating,
  };
}
