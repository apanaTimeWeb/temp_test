'use client';
// RESPONSIBILITY: Safe bulk soft-delete mutation for unoccupied FREE seats in admin_seats_matrix.

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import { bulkDeleteAdminMatrixSeats } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

export interface SeatBulkDeletePayload {
  branchId: string;
  prefix?: string;
  startNumber: number;
  endNumber: number;
  padWidth?: number;
}

type FingerprintedKey = { sig: string; key: string } | null;

export function useAdminSeatsMatrixBulkDeleteMutation() {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const queryClient = useQueryClient();
  const keyRef = useRef<FingerprintedKey>(null);

  const errorMessages = {
    network: t('errorNetwork'),
    timeout: t('errorTimeout'),
    generic: t('errorGeneric'),
  };

  const invalidateSeatPeers = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'seats', 'management'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'shifts', 'gap'] });
    void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
  };

  const mutation = useMutation({
    mutationFn: (v: { payload: SeatBulkDeletePayload; idempotencyKey: string }) =>
      bulkDeleteAdminMatrixSeats(v.payload, v.idempotencyKey),
    onSuccess: () => {
      keyRef.current = null;
      invalidateSeatPeers();
    },
  });

  const bulkDeleteSeats = (payload: SeatBulkDeletePayload, onDone: () => void) => {
    if (!payload.branchId || payload.branchId.toUpperCase() === 'ALL') {
      toast.error('Select a specific branch before deleting seats.', { id: 'admin-seat-matrix-bulk-delete-error' });
      return;
    }
    const prefixClean = (payload.prefix ?? '').trim().toUpperCase();
    const sig = JSON.stringify({
      op: 'BULK_DELETE',
      branchId: payload.branchId,
      prefixClean,
      startNumber: payload.startNumber,
      endNumber: payload.endNumber,
      padWidth: payload.padWidth ?? null,
    });
    if (keyRef.current?.sig !== sig) {
      keyRef.current = { sig, key: createIdempotencyKey() };
    }
    mutation.mutate(
      { payload: { ...payload, prefix: prefixClean }, idempotencyKey: keyRef.current.key },
      {
        onSuccess: (res) => {
          const skipNote = res.skippedCodes.length > 0 ? ` (${res.skippedCodes.length} occupied/maintenance skipped)` : '';
          toast.success(`Deleted ${res.totalDeleted} unoccupied seat(s)${skipNote}.`, { id: 'admin-seat-matrix-bulk-delete-success' });
          onDone();
        },
        onError: (err) => {
          toast.error(resolveAdminSeatsMatrixErrorMessage(err, errorMessages), { id: 'admin-seat-matrix-bulk-delete-error' });
        },
      },
    );
  };

  return { bulkDeleteSeats, isBulkDeleting: mutation.isPending };
}
