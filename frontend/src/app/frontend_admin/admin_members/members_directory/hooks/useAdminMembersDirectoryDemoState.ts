'use client';

import {
  ADMIN_MEMBERS_CATEGORY_FIXTURES,
  ADMIN_MEMBERS_DEPARTMENT_FIXTURES,
  ADMIN_MEMBERS_FIXTURES,
  ADMIN_MEMBERS_RENEWAL_FIXTURES,
} from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.demo_data';
import type {
  AdminMembersCategory,
  AdminMembersCreateFormValues,
  AdminMembersDemoMutationResult,
  AdminMembersDepartment,
  AdminMembersMember,
  AdminMembersRenewal,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useState } from 'react';

export function useAdminMembersDirectoryDemoState(isDemoMode: boolean) {
  const [demoMembers, setDemoMembers] = useState<readonly AdminMembersMember[]>(() =>
    isDemoMode ? ADMIN_MEMBERS_FIXTURES : []
  );
  const [nextDemoMemberSequence, setNextDemoMemberSequence] = useState(
    () =>
      ADMIN_MEMBERS_FIXTURES.reduce((max, member) => {
        const match = /^MEM-(\d+)$/.exec(member.id);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0) + 1
  );
  const [demoCategories, setDemoCategories] = useState<AdminMembersCategory[]>(() =>
    isDemoMode ? ADMIN_MEMBERS_CATEGORY_FIXTURES.map((category) => ({ ...category })) : []
  );
  const [demoDepartments, setDemoDepartments] = useState<AdminMembersDepartment[]>(() =>
    isDemoMode ? ADMIN_MEMBERS_DEPARTMENT_FIXTURES.map((department) => ({ ...department })) : []
  );
  const [demoRenewals, setDemoRenewals] = useState<AdminMembersRenewal[]>(() =>
    isDemoMode ? ADMIN_MEMBERS_RENEWAL_FIXTURES.map((renewal) => ({ ...renewal, reminderRecorded: false })) : []
  );

  const createDemoCategory = (name: string): AdminMembersDemoMutationResult => {
    const normalized = name.trim();
    if (!isDemoMode) return 'blocked';
    if (!normalized) return 'invalid';
    if (demoCategories.some((c) => c.name.toLocaleLowerCase() === normalized.toLocaleLowerCase())) return 'duplicate';
    setDemoCategories((current) => [...current, { name: normalized, members: 0, color: 'primary' }]);
    return 'created';
  };

  const createDemoDepartment = (name: string, head: string): AdminMembersDemoMutationResult => {
    const normalizedName = name.trim();
    const normalizedHead = head.trim();
    if (!isDemoMode) return 'blocked';
    if (!normalizedName || !normalizedHead) return 'invalid';
    if (demoDepartments.some((d) => d.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase())) return 'duplicate';
    setDemoDepartments((current) => [...current, { name: normalizedName, head: normalizedHead, members: 0 }]);
    return 'created';
  };

  const recordDemoRenewalReminder = (memberName: string): boolean => {
    if (!isDemoMode || demoRenewals.some((r) => r.member === memberName && r.reminderRecorded)) return false;
    setDemoRenewals((current) => current.map((r) => (r.member === memberName ? { ...r, reminderRecorded: true } : r)));
    return true;
  };

  const addDemoMember = (values: AdminMembersCreateFormValues) => {
    const newMember: AdminMembersMember = {
      id: `MEM-${String(nextDemoMemberSequence).padStart(3, '0')}`,
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      plan: values.plan.trim(),
      branch: values.branch?.trim() || undefined,
      shift: values.shift?.trim() || undefined,
      seat: values.seat?.trim() || undefined,
      locker: values.locker?.trim() || undefined,
      feeStatus: 'Paid',
      status: 'Active',
      expiryDate: '',
    };
    setDemoMembers((current) => [...current, newMember]);
    setNextDemoMemberSequence((current) => current + 1);
    return newMember;
  };

  const bulkAddDemoMembers = (newMembers: Array<Omit<AdminMembersMember, 'id' | 'status' | 'feeStatus' | 'expiryDate'>>) => {
    let seq = nextDemoMemberSequence;
    const created: AdminMembersMember[] = newMembers.map((m) => ({
      id: `MEM-${String(seq++).padStart(3, '0')}`,
      name: m.name.trim(),
      email: m.email.trim(),
      phone: m.phone.trim(),
      plan: m.plan.trim() || 'Standard Monthly',
      branch: m.branch?.trim() || undefined,
      shift: m.shift?.trim() || undefined,
      seat: m.seat?.trim() || undefined,
      feeStatus: 'Paid',
      status: 'Active',
      expiryDate: '',
    }));
    setDemoMembers((current) => [...created, ...current]);
    setNextDemoMemberSequence(seq);
    return created;
  };

  return {
    demoMembers,
    setDemoMembers,
    demoCategories,
    demoDepartments,
    demoRenewals,
    createDemoCategory,
    createDemoDepartment,
    recordDemoRenewalReminder,
    addDemoMember,
    bulkAddDemoMembers,
  };
}
