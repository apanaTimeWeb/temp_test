'use client';

import {
  approveManagerReferralBonus,
  createManagerReferralBonus,
  fetchManagerReferralBonuses,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { getInitialDemoReferrals } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.demo_data';
import type { ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { writeBrowserStorageItem } from '@/lib/browserStorage';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) return (data as { items: unknown[] }).items;
  return [];
}

/** Manages live referral bonus records, demo-vs-live separation, and approve/create mutations. */
export function useManagerMembersReferralBonusData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [records, setRecords] = useState<ReferralRow[]>(() =>
    isDemoMode ? getInitialDemoReferrals() : [],
  );

  const updateRecords = useCallback(
    (updater: (prev: ReferralRow[]) => ReferralRow[]) => {
      setRecords((prev) => {
        const next = updater(prev);
        if (isDemoMode) {
          try {
            writeBrowserStorageItem('manager_members_referral_records', JSON.stringify(next));
          } catch {
            // Safe storage fallback
          }
        }
        return next;
      });
    },
    [isDemoMode],
  );

  const loadReferrals = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerReferralBonuses();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load referral records', { id: 'referral-load-error' });
        return;
      }
      setRecords(parseArrayPayload(res.data) as ReferralRow[]);
    } catch (err) {
      if (isActive && !isActive()) return;
      setRecords([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load referral records', { id: 'referral-load-error' });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadReferrals(() => active);
    return () => { active = false; };
  }, [isDemoMode, loadReferrals]);

  const approveReferral = useCallback(
    async (id: string): Promise<boolean> => {
      if (!isDemoMode) {
        try {
          const res = await approveManagerReferralBonus(id, createIdempotencyKey());
          if (!res.success) {
            toast.error(res.message || 'Failed to approve referral', { id: 'referral-approve-error' });
            return false;
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to approve referral', { id: 'referral-approve-error' });
          return false;
        }
      }
      updateRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'Credited' } : r)));
      if (!isDemoMode) void loadReferrals();
      return true;
    },
    [isDemoMode, loadReferrals, updateRecords],
  );

  const createReferral = useCallback(
    async (newRow: ReferralRow): Promise<{ ok: boolean; createdId?: string }> => {
      if (isDemoMode) return { ok: true, createdId: newRow.id };
      try {
        const res = await createManagerReferralBonus(
          {
            referrerMemberId: (newRow as unknown as { referrerMemberId?: string }).referrerMemberId ?? newRow.referrer,
            referredMemberName: newRow.referred,
            bonusMinor: Math.max(1, Math.round((Number(newRow.bonus) || 100) * 100)),
          },
          createIdempotencyKey(),
        );
        if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
          toast.error(res.message || 'Failed to create referral', { id: 'referral-add-error' });
          return { ok: false };
        }
        const createdId = String((res.data as Record<string, unknown>).id);
        updateRecords((prev) => [{ ...newRow, id: createdId }, ...prev]);
        void loadReferrals();
        return { ok: true, createdId };
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create referral', { id: 'referral-add-error' });
        return { ok: false };
      }
    },
    [isDemoMode, loadReferrals, updateRecords],
  );

  return { isDemoMode, records, updateRecords, setRecords, approveReferral, createReferral };
}
