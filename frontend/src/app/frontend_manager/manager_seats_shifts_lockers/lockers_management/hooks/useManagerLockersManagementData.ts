'use client';

import {
  allotManagerLocker,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { extractManagerLockerRows, mapManagerLockerRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementMapper';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerLockersManagementData() {
  const [lockers, setLockers] = useState<Locker[]>([]);

  const loadLockers = useCallback(async () => {
    const res = await fetchManagerLockers();
    if (!res.success) {
      toast.error(res.error || 'Failed to load lockers', { id: 'lockers-fetch-error' });
      return;
    }
    setLockers(extractManagerLockerRows(res.data).map(mapManagerLockerRow));
  }, []);

  useEffect(() => {
    let active = true;
    void fetchManagerLockers()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.error || 'Failed to load lockers', { id: 'lockers-fetch-error' });
          return;
        }
        setLockers(extractManagerLockerRows(res.data).map(mapManagerLockerRow));
      })
      .catch((err: unknown) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load lockers', { id: 'lockers-fetch-error' });
          setLockers([]);
        }
      });
    return () => { active = false; };
  }, []);

  const runLiveMutation = useCallback(
    async (action: () => Promise<{ success: boolean; error?: string }>, fallbackMsg: string, toastId: string) => {
      try {
        const res = await action();
        if (!res.success) {
          toast.error(res.error || fallbackMsg, { id: toastId });
          return false;
        }
        await loadLockers();
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : fallbackMsg, { id: toastId });
        return false;
      }
    },
    [loadLockers],
  );

  const assignLocker = useCallback(
    async (lockerId: string, _studentName: string, studentId: string, _keyNumber?: string, expiryDate?: string) => {
      return runLiveMutation(
        () => allotManagerLocker(lockerId, { memberId: studentId || lockerId, expiryDate: expiryDate || undefined }),
        `Failed to allot locker #${lockerId}`,
        `locker-assign-error-${lockerId}`,
      );
    },
    [runLiveMutation],
  );

  const reportLostKey = useCallback(
    async (lockerId: string, fineAmount: number, _vacateNow: boolean) => {
      return runLiveMutation(
        () => reportManagerLockerLostKey(lockerId, Math.max(0, Math.round(Number(fineAmount || 0) * 100))),
        `Failed to report lost key for locker #${lockerId}`,
        `locker-lost-key-error-${lockerId}`,
      );
    },
    [runLiveMutation],
  );

  const vacateLocker = useCallback(
    async (lockerId: string) => {
      return runLiveMutation(
        () => releaseManagerLocker(lockerId),
        `Failed to release locker #${lockerId}`,
        `locker-vacate-error-${lockerId}`,
      );
    },
    [runLiveMutation],
  );

  const addLocalLocker = useCallback((newLocker: Locker) => {
    setLockers((prev) => [newLocker, ...prev]);
  }, []);

  return { lockers, assignLocker, reportLostKey, vacateLocker, addLocalLocker };
}
