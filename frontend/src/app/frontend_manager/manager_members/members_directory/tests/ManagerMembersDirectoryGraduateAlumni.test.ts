import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { graduateMemberToAlumni } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryGraduateAlumni';
import { beforeEach,describe,expect,it,vi } from 'vitest';

describe('ManagerMembersDirectoryGraduateAlumni', () => {
  const sampleMember: ManagerMembersDirectoryRecord = {
    id: 'LIB-001',
    name: 'Aman Verma',
    phone: '9876543210',
    email: 'aman@example.com',
    type: 'Pro',
    status: 'Active',
    joinDate: '2025-01-01',
    expiryDate: '2025-12-31',
    seat: 'Seat 14',
    locker: 'L-02',
    preparationFor: 'UPSC Civil Services',
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('vacates seat and locker without writing alumni or deposit PII to localStorage (Rule 15F.8)', () => {
    const onUpdateMock = vi.fn();
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const updated = graduateMemberToAlumni(
      sampleMember,
      {
        exam: 'UPSC Civil Services',
        designation: 'AIR 142 (IAS)',
        currentStatus: 'Cleared Exam',
        duration: '14 Months',
        testimonial: 'Great environment for study.',
        leftDate: '2026-05-15',
        releaseSeat: true,
        depositSettlementStatus: 'Refunded',
        depositAmount: 500,
      },
      onUpdateMock
    );

    expect(updated.seat).toBeUndefined();
    expect(updated.locker).toBeUndefined();
    expect(updated.remarks).toContain('Graduated to Alumni: UPSC Civil Services (AIR 142 (IAS))');
    expect(updated.remarks).toContain('Deposit: Refunded (₹500)');
    expect(onUpdateMock).toHaveBeenCalledWith(updated);

    expect(localStorage.getItem('manager_alumni_records')).toBeNull();
    expect(localStorage.getItem('manager_finance_security_deposits_records')).toBeNull();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('preserves seat when releaseSeat is false', () => {
    const onUpdateMock = vi.fn();

    const updated = graduateMemberToAlumni(
      sampleMember,
      {
        exam: 'GATE CS',
        designation: 'AIR 50',
        currentStatus: 'Higher Studies',
        duration: '6 Months',
        testimonial: '',
        leftDate: '2026-06-01',
        releaseSeat: false,
        depositSettlementStatus: 'Held',
        depositAmount: 500,
      },
      onUpdateMock
    );

    expect(updated.seat).toBe('Seat 14');
    expect(updated.locker).toBe('L-02');
    expect(updated.remarks).toContain('Deposit: Held (₹500)');
  });

  it('does not mutate finance deposits ledger in localStorage when graduating (Rule 15F.8)', () => {
    // Pre-populate finance deposits with held deposit to verify client helper does not mutate it
    localStorage.setItem(
      'manager_finance_security_deposits_records',
      JSON.stringify([
        {
          id: 'DEP-101',
          studentName: 'Aman Verma',
          smartId: 'LIB-001',
          phone: '9876543210',
          depositAmount: 50000,
          status: 'held',
          collectedDate: '2025-01-01',
        },
      ])
    );

    const updated = graduateMemberToAlumni(
      sampleMember,
      {
        exam: 'SSC CGL',
        designation: 'Auditor',
        currentStatus: 'Employed',
        duration: '10 Months',
        testimonial: '',
        leftDate: '2026-07-01',
        releaseSeat: true,
        depositSettlementStatus: 'Refunded',
        depositAmount: 500,
      }
    );

    expect(updated.remarks).toContain('Graduated to Alumni: SSC CGL (Auditor)');
    expect(updated.remarks).toContain('Deposit: Refunded (₹500)');
    const deposits = JSON.parse(localStorage.getItem('manager_finance_security_deposits_records')!) as Array<{ smartId: string; status: string }>;
    const matching = deposits.find((d) => d.smartId === 'LIB-001');
    expect(matching).toBeDefined();
    expect(matching?.status).toBe('held');
  });
});

