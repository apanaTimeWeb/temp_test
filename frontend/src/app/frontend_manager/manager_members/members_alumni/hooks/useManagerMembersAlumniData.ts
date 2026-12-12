'use client';

import {
  createManagerAlumniRecord,
  fetchManagerAlumniActiveMembers,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import {
  MANAGER_MEMBERS_ALUMNI_DEMO_RECORDS,
  MANAGER_MEMBERS_ALUMNI_DEMO_STUDENTS,
  type AlumniDemoStudentOption,
} from '@/app/frontend_manager/manager_members/members_alumni/config/manager_members_alumni.demo_data';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { readStoredJsonList } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Manages live alumni records, demo-vs-live separation, and alumni creation mutations. */
export function useManagerMembersAlumniData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [records, setRecords] = useState<MembersAlumniRow[]>(() =>
    isDemoMode ? MANAGER_MEMBERS_ALUMNI_DEMO_RECORDS : [],
  );

  const loadAlumniRecords = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerAlumniRecords();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load alumni records', { id: 'alumni-load-error' });
        return;
      }
      setRecords(parseArrayPayload(res.data) as MembersAlumniRow[]);
    } catch (err) {
      if (isActive && !isActive()) return;
      setRecords([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load alumni records', {
        id: 'alumni-load-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadAlumniRecords(() => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, loadAlumniRecords]);

  const createAlumni = useCallback(
    async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; record?: MembersAlumniRow; error?: string }> => {
      if (isDemoMode) return { ok: true, record: newRecord };
      try {
        const res = await createManagerAlumniRecord(
          {
            memberId: (newRecord as unknown as { memberId?: string }).memberId ?? newRecord.id,
            leftDate: newRecord.leftDate,
            duration: newRecord.duration,
            exam: newRecord.exam,
            currentStatus: newRecord.currentStatus,
            ...(newRecord.designation ? { designation: newRecord.designation } : {}),
            ...(newRecord.testimonial ? { testimonial: newRecord.testimonial } : {}),
          },
          createIdempotencyKey(),
        );
        if (!res.success || !res.data || typeof res.data !== 'object') {
          const msg = res.message || 'Failed to archive alumni record.';
          toast.error(msg, { id: 'alumni-create-error' });
          return { ok: false, error: msg };
        }
        const created: MembersAlumniRow = { ...newRecord, id: String(res.data.id ?? newRecord.id) };
        setRecords((prev) => [created, ...prev]);
        void loadAlumniRecords();
        return { ok: true, record: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to archive alumni record.';
        toast.error(msg, { id: 'alumni-create-error' });
        return { ok: false, error: msg };
      }
    },
    [isDemoMode, loadAlumniRecords],
  );

  return { isDemoMode, records, setRecords, createAlumni };
}

/** Manages active student options for the Add Alumni modal without cross-submodule imports. */
export function useManagerMembersAlumniActiveMembers(isOpen: boolean) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveStudents, setLiveStudents] = useState<AlumniDemoStudentOption[]>([]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    let active = true;
    void fetchManagerAlumniActiveMembers()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load active members', { id: 'alumni-members-load-error' });
          return;
        }
        const rows = parseArrayPayload(res.data);
        setLiveStudents(
          rows.map((raw) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.memberCode ?? r.id ?? ''),
              name: String(r.name ?? 'Member'),
              phone: String(r.phone ?? ''),
              department: typeof r.department === 'string' ? r.department : undefined,
              status: String(r.status ?? 'Active'),
            };
          }),
        );
      })
      .catch((err) => {
        if (!active) return;
        setLiveStudents([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load active members', {
          id: 'alumni-members-load-error',
        });
      });
    return () => {
      active = false;
    };
  }, [isOpen, isDemoMode]);

  return useMemo<AlumniDemoStudentOption[]>(
    () => (isDemoMode ? (readStoredJsonList<AlumniDemoStudentOption>('manager_member_records') ?? MANAGER_MEMBERS_ALUMNI_DEMO_STUDENTS) : liveStudents),
    [isDemoMode, liveStudents],
  );
}
