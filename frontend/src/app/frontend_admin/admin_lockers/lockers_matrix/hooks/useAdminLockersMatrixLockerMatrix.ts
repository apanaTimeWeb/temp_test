'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersLockerMatrix -> admin_lockers_matrix_api -> backend.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import {
  fetchAdminLockerPolicy,
  fetchAdminLockersLockers,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import type {
  AdminLockersLockerMatrixStatus,
  AdminLockersLockerMatrixViewModel,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';

function normalizeLockerMatrixStatus(rawStatus: unknown): AdminLockersLockerMatrixStatus {
  if (typeof rawStatus !== 'string') return 'unknown';
  const normalized = rawStatus.trim().toLowerCase();
  if (normalized === 'free') return 'free';
  if (normalized === 'occupied' || normalized === 'expired') return 'occupied';
  if (normalized === 'maintenance') return 'maintenance';
  return 'unknown';
}

export function useAdminLockersLockerMatrix(branchId?: string) {
  return useQuery({
    queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list(
      { branchId: branchId ?? 'all' },
      { resource: 'locker-matrix' },
    ),
    queryFn: async (): Promise<AdminLockersLockerMatrixViewModel[]> => {
      const records = await fetchAdminLockersLockers(branchId);
      if (!records || records.length === 0) {
        return [];
      }
      return records.map((item) => {
        const rec = item as Record<string, unknown>;
        const status = normalizeLockerMatrixStatus(rec.status);
        const studentName =
          typeof rec.studentName === 'string' && rec.studentName.trim()
            ? rec.studentName
            : typeof rec.student === 'string' && rec.student.trim()
              ? rec.student
              : undefined;
        const phone =
          typeof rec.studentPhone === 'string' && rec.studentPhone.trim()
            ? rec.studentPhone
            : typeof rec.phone === 'string' && rec.phone.trim()
              ? rec.phone
              : undefined;
        const expiry =
          typeof rec.expiryDate === 'string' && rec.expiryDate.trim()
            ? rec.expiryDate
            : typeof rec.expiry === 'string' && rec.expiry.trim()
              ? rec.expiry
              : undefined;
        return {
          uuid: item.id !== undefined ? String(item.id) : undefined,
          id: item.lockerNumber.replace(/^L-/, ''),
          status,
          student: studentName,
          smartId: typeof rec.smartId === 'string' && rec.smartId.trim() ? rec.smartId : undefined,
          phone,
          shift: typeof rec.shift === 'string' && rec.shift.trim() ? rec.shift : undefined,
          expiry,
          branchId: typeof rec.branchId === 'string' ? rec.branchId : undefined,
          branchName: typeof rec.branchName === 'string' ? rec.branchName : undefined,
          allottedByManager: typeof rec.allottedByManager === 'string' && rec.allottedByManager.trim() ? rec.allottedByManager : undefined,
          allottedDate: typeof rec.allottedDate === 'string' && rec.allottedDate.trim() ? rec.allottedDate : undefined,
          keyNumber: typeof rec.keyNumber === 'string' && rec.keyNumber.trim() ? rec.keyNumber : undefined,
          seatNumber: typeof rec.seatNumber === 'string' && rec.seatNumber.trim() ? rec.seatNumber : undefined,
          lostKeyReported: typeof rec.lostKeyReported === 'boolean' ? rec.lostKeyReported : undefined,
          lostKeyFine:
            rec.lostKeyFineMinor !== undefined && Number.isFinite(Number(rec.lostKeyFineMinor))
              ? Number(rec.lostKeyFineMinor) / 100
              : undefined,
        };
      });
    },
    placeholderData: keepPreviousData,
  });
}

export function useAdminLockerPolicy(branchId?: string) {
  return useQuery({
    queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list(
      { branchId: branchId ?? 'all' },
      { resource: 'locker-policy' },
    ),
    queryFn: async () => {
      const policy = await fetchAdminLockerPolicy(branchId);
      return {
        monthlyRent: Math.round(Number(policy.monthlyRentMinor) / 100),
        securityDeposit: Math.round(Number(policy.securityDepositMinor) / 100),
        lostKeyFee: Math.round(Number(policy.lostKeyFeeMinor) / 100),
        lateFeePerDay: Math.round(Number(policy.lateFeePerDayMinor) / 100),
        currency: policy.currency || 'INR',
      };
    },
    placeholderData: keepPreviousData,
  });
}
