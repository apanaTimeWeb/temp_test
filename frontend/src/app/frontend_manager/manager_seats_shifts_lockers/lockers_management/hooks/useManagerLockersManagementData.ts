'use client';

import {
  allotManagerLocker,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import {
  MANAGER_LOCKERS_SAMPLE_DATA,
  type ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.demo_data';
import { extractManagerLockerRows, mapManagerLockerRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementMapper';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerLockersManagementData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [lockers, setLockers] = useState<Locker[]>(() =>
    isDemoMode ? [...MANAGER_LOCKERS_SAMPLE_DATA] : []
  );

  const loadLockers = useCallback(async () => {
    if (isDemoMode) return;
    const res = await fetchManagerLockers();
    if (!res.success) {
      toast.error(res.error || 'Failed to load lockers', { id: 'lockers-fetch-error' });
      return;
    }
    setLockers(extractManagerLockerRows(res.data).map(mapManagerLockerRow));
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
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
  }, [isDemoMode]);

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
    async (lockerId: string, studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) => {
      if (!isDemoMode) {
        return runLiveMutation(
          () => allotManagerLocker(lockerId, { memberId: studentId || lockerId, expiryDate: expiryDate || undefined }),
          `Failed to allot locker #${lockerId}`,
          `locker-assign-error-${lockerId}`,
        );
      }
      setLockers((prev) =>
        prev.map((l) =>
          l.lockerId === lockerId
            ? {
                ...l,
                status: 'Occupied' as const,
                assignedTo: studentName,
                studentId: studentId || `LIB-${Math.floor(100 + Math.random() * 900)}`,
                assignedSince: new Date().toISOString().slice(0, 10),
                keyNumber: keyNumber || l.keyNumber || `KEY-${lockerId}`,
                expiryDate: expiryDate || l.expiryDate,
                lostKeyReported: false,
                lostKeyFine: undefined,
              }
            : l
        )
      );
      return true;
    },
    [isDemoMode, runLiveMutation],
  );

  const reportLostKey = useCallback(
    async (lockerId: string, fineAmount: number, vacateNow: boolean) => {
      if (!isDemoMode) {
        return runLiveMutation(
          () => reportManagerLockerLostKey(lockerId, Math.max(0, Math.round(Number(fineAmount || 0) * 100))),
          `Failed to report lost key for locker #${lockerId}`,
          `locker-lost-key-error-${lockerId}`,
        );
      }
      setLockers((prev) =>
        prev.map((l) => {
          if (l.lockerId !== lockerId) return l;
          return vacateNow
            ? { ...l, status: 'Free' as const, assignedTo: '—', studentId: '—', assignedSince: '—', lostKeyReported: false, lostKeyFine: undefined }
            : { ...l, lostKeyReported: true, lostKeyFine: fineAmount };
        })
      );
      return true;
    },
    [isDemoMode, runLiveMutation],
  );

  const vacateLocker = useCallback(
    async (lockerId: string) => {
      if (!isDemoMode) {
        return runLiveMutation(
          () => releaseManagerLocker(lockerId),
          `Failed to release locker #${lockerId}`,
          `locker-vacate-error-${lockerId}`,
        );
      }
      setLockers((prev) =>
        prev.map((l) => (l.lockerId === lockerId ? { ...l, status: 'Free' as const, assignedTo: '-', assignedSince: '-' } : l))
      );
      return true;
    },
    [isDemoMode, runLiveMutation],
  );

  const addLocalLocker = useCallback((newLocker: Locker) => {
    setLockers((prev) => [newLocker, ...prev]);
  }, []);

  return { lockers, assignLocker, reportLostKey, vacateLocker, addLocalLocker };
}
