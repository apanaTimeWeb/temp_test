'use client';
// DATA FLOW: liveMembers + branches -> useAdminMembersDirectoryDerived -> secondary directory views.

import type {
  AdminMembersCategory,
  AdminMembersDemoMutationResult,
  AdminMembersDepartment,
  AdminMembersMember,
  AdminMembersRenewal,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

const CATEGORY_COLORS = ['primary', 'purple', 'warning'] as const;

export function useAdminMembersDirectoryDerived(
  liveMembers: readonly AdminMembersMember[],
  branches: ReadonlyArray<{ id: string; name: string }>,
) {
  const t = useTranslations('ADMIN_MEMBERS');
  const [remindedMembers, setRemindedMembers] = useState<ReadonlySet<string>>(() => new Set());
  const [customCategories, setCustomCategories] = useState<AdminMembersCategory[]>([]);
  const [customDepartments, setCustomDepartments] = useState<AdminMembersDepartment[]>([]);

  const categories = useMemo<readonly AdminMembersCategory[]>(() => {
    const counts = new Map<string, number>();
    for (const member of liveMembers) {
      const mRecord = member as AdminMembersMember & { category?: string | null };
      const label = mRecord.category?.trim() || member.plan?.trim() || 'General';
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const derived: AdminMembersCategory[] = Array.from(counts.entries()).map(([name, count], idx) => ({
      name,
      members: count,
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!,
    }));
    const existing = new Set(derived.map((c) => c.name.toLowerCase()));
    return [...derived, ...customCategories.filter((c) => !existing.has(c.name.toLowerCase()))];
  }, [liveMembers, customCategories]);

  const departments = useMemo<readonly AdminMembersDepartment[]>(() => {
    const branchCounts = new Map<string, number>();
    for (const b of branches) branchCounts.set(b.name, 0);
    for (const m of liveMembers) {
      const mRecord = m as AdminMembersMember & { department?: string | null };
      const label = mRecord.department?.trim() || m.branch?.trim() || branches[0]?.name || 'Primary Branch';
      branchCounts.set(label, (branchCounts.get(label) ?? 0) + 1);
    }
    const derived: AdminMembersDepartment[] = Array.from(branchCounts.entries()).map(([name, count]) => ({
      name,
      head: 'Branch Manager',
      members: count,
    }));
    const existing = new Set(derived.map((d) => d.name.toLowerCase()));
    return [...derived, ...customDepartments.filter((d) => !existing.has(d.name.toLowerCase()))];
  }, [liveMembers, branches, customDepartments]);

  const renewals = useMemo<readonly AdminMembersRenewal[]>(() => {
    const nowMs = Date.now();
    return liveMembers
      .map((m) => {
        const expMs = m.expiryDate ? new Date(m.expiryDate).getTime() : NaN;
        const diffDays = Number.isFinite(expMs) ? Math.ceil((expMs - nowMs) / 86_400_000) : 0;
        if (!Number.isFinite(expMs) || diffDays > 30) return null;
        const absDays = Math.max(1, Math.abs(diffDays));
        const expiresIn: AdminMembersRenewal['expiresIn'] =
          absDays >= 14 ? { unit: 'week', value: Math.round(absDays / 7) } : { unit: 'day', value: absDays };
        return {
          member: m.name,
          plan: m.plan,
          expiresIn,
          reminderRecorded: remindedMembers.has(m.name),
        };
      })
      .filter((r): r is AdminMembersRenewal => r !== null);
  }, [liveMembers, remindedMembers]);

  const createCategory = (name: string): AdminMembersDemoMutationResult => {
    const trimmed = name.trim();
    if (!trimmed) return 'invalid';
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) return 'duplicate';
    setCustomCategories((prev) => [...prev, { name: trimmed, members: 0, color: 'primary' }]);
    return 'created';
  };

  const createDepartment = (name: string, head: string): AdminMembersDemoMutationResult => {
    const tName = name.trim();
    const tHead = head.trim();
    if (!tName || !tHead) return 'invalid';
    if (departments.some((d) => d.name.toLowerCase() === tName.toLowerCase())) return 'duplicate';
    setCustomDepartments((prev) => [...prev, { name: tName, head: tHead, members: 0 }]);
    return 'created';
  };

  const recordRenewalReminder = (memberName: string): boolean => {
    const target = liveMembers.find((m) => m.name === memberName);
    setRemindedMembers((prev) => new Set(prev).add(memberName));
    if (target?.phone) {
      const digits = target.phone.replace(/\D/g, '');
      const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
      const phone = clean.length === 10 ? `91${clean}` : clean;
      if (typeof window !== 'undefined' && phone.length >= 10) {
        const popup = window.open(
          `https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${target.name}, your ${target.plan} membership is due for renewal. Please renew soon.`)}`,
          '_blank',
          'noopener,noreferrer',
        );
        if (popup) popup.opener = null;
      }
    } else {
      toast.success(t('RENEWAL_REMINDER_QUEUED', { name: memberName }), { id: 'admin-members-renewal-reminder' });
    }
    return true;
  };

  return { categories, departments, renewals, createCategory, createDepartment, recordRenewalReminder };
}
