'use client';
// RESPONSIBILITY: Seat allocate/vacate mutation orchestration composing status/shift/bulk hooks.

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  allocateAdminMatrixSeat,
  vacateAdminMatrixSeat,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import type { SeatAllocationInput } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import { ADMIN_SEATS_MATRIX_UUID_PATTERN } from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import { useAdminSeatsMatrixBulkDeleteMutation } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixBulkDeleteMutation';
import { useAdminSeatsMatrixStatusMutations } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixStatusMutations';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useAdminSeatsMatrixMutations() {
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
  const allocateKeyRef = useRef<FingerprintedKey>(null);
  const vacateKeyRef = useRef<FingerprintedKey>(null);
  const { toggleMaintenance, quickShiftChange, bulkGenerateSeats, isStatusMutating, isBulkGenerating, bulkProgress } =
    useAdminSeatsMatrixStatusMutations();
  const { bulkDeleteSeats, isBulkDeleting } = useAdminSeatsMatrixBulkDeleteMutation();

  const invalidateSeatPeers = () => {
    ([['admin', 'seats', 'management'], ['admin_lockers_matrix'], ['admin', 'shifts', 'gap'], ['admin_dashboard_overview']] as const).forEach((k) => void queryClient.invalidateQueries({ queryKey: k }));
    void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
  };

  const allocateMutation = useMutation({
    mutationFn: ({
      uuid,
      body,
      idempotencyKey,
    }: {
      uuid: string;
      body: Parameters<typeof allocateAdminMatrixSeat>[1];
      idempotencyKey: string;
    }) => allocateAdminMatrixSeat(uuid, body, idempotencyKey),
    onSuccess: () => { allocateKeyRef.current = null; invalidateSeatPeers(); },
  });

  const vacateMutation = useMutation({
    mutationFn: ({ uuid, idempotencyKey }: { uuid: string; idempotencyKey: string }) =>
      vacateAdminMatrixSeat(uuid, idempotencyKey),
    onSuccess: () => { vacateKeyRef.current = null; invalidateSeatPeers(); },
  });

  const allocateSeat = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    input: SeatAllocationInput,
    onDone: () => void,
  ) => {
    const studentName = input.student.trim();
    if (!studentName) {
      toast.error('Student name is required.', { id: 'admin-seat-matrix-allocate-invalid' });
      return;
    }
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for allocation.', { id: 'admin-seat-matrix-allocate-error' });
      return;
    }
    const body = {
      studentName,
      ...(input.smartId.trim() ? { smartId: input.smartId.trim() } : {}),
      ...(input.phone.trim() ? { phone: input.phone.trim() } : {}),
      ...(input.shift ? { shiftName: input.shift } : {}),
      ...(input.plan ? { planName: input.plan } : {}),
      ...(input.locker.trim() ? { lockerCode: input.locker.trim() } : {}),
      ...(input.expiry ? { expiryDate: input.expiry } : {}),
    };
    const idempotencyKey = resolveIdempotencyKey(
      allocateKeyRef,
      JSON.stringify({ op: 'ALLOCATE', uuid: selectedSeat.uuid, body }),
    );
    allocateMutation.mutate(
      { uuid: selectedSeat.uuid, body, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} successfully allocated to ${studentName}`, {
            id: 'admin-seat-matrix-allocate',
          });
          onDone();
        },
        onError: (err) => {
          toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-allocate-error' });
        },
      },
    );
  };

  const vacateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, onDone: () => void) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for vacate action.', { id: 'admin-seat-matrix-vacate-error' });
      return;
    }
    const idempotencyKey = resolveIdempotencyKey(
      vacateKeyRef,
      JSON.stringify({ op: 'VACATE', uuid: selectedSeat.uuid }),
    );
    vacateMutation.mutate(
      { uuid: selectedSeat.uuid, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} vacated and marked available`, {
            id: 'admin-seat-matrix-vacate',
          });
          onDone();
        },
        onError: (err) => {
          toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-vacate-error' });
        },
      },
    );
  };

  return {
    allocateSeat,
    vacateSeat,
    toggleMaintenance,
    quickShiftChange,
    bulkGenerateSeats,
    bulkDeleteSeats,
    isBulkGenerating,
    isBulkDeleting,
    bulkProgress,
    isMutating: allocateMutation.isPending || vacateMutation.isPending || isStatusMutating || isBulkDeleting,
  };
}
