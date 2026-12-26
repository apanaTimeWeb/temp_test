import {
  checkMemberDepositSettlement,
  formatAlumniCurrency,
  getDepositSettlementFinanceUrl,
  settleAndRefundDepositInLedger,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('ManagerMembersAlumniDepositSettlement (authoritative server-backed)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('returns No Deposit when student is null or has no server deposit fields', () => {
    expect(checkMemberDepositSettlement(null)).toEqual({
      hasHeldDeposit: false,
      amount: 0,
      status: 'No Deposit',
    });
    expect(checkMemberDepositSettlement({ id: 'LIB-993' })).toEqual({
      hasHeldDeposit: false,
      amount: 0,
      status: 'No Deposit',
    });
  });

  it('reads exact securityDepositMinor without >2000 heuristic or localStorage', () => {
    localStorage.setItem(
      'manager_finance_security_deposits_records',
      JSON.stringify([{ id: 'DEP-101', smartId: 'LIB-991', depositAmount: 999999, status: 'held' }]),
    );
    expect(checkMemberDepositSettlement({ id: 'LIB-991', securityDepositMinor: 1500 })).toEqual({
      hasHeldDeposit: true,
      amount: 15,
      amountMinor: 1500,
      status: 'Held',
    });
    expect(checkMemberDepositSettlement({ id: 'LIB-994', securityDeposit: 500.75 })).toEqual({
      hasHeldDeposit: true,
      amount: 500.75,
      amountMinor: 50075,
      status: 'Held',
    });
  });

  it('builds PII-free UUID-only finance settlement URLs', () => {
    expect(getDepositSettlementFinanceUrl('uuid-1234')).toBe(
      '/frontend_manager/manager_finance/finance_security_deposits?memberId=uuid-1234',
    );
    expect(getDepositSettlementFinanceUrl()).toBe(
      '/frontend_manager/manager_finance/finance_security_deposits',
    );
    expect(formatAlumniCurrency(500.75, 'INR')).toContain('500.75');
  });

  it('keeps settleAndRefundDepositInLedger as a safe no-op without mutating localStorage', () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const ok = settleAndRefundDepositInLedger({ id: 'LIB-777', name: 'Vikram Singh', phone: '9876599999' }, 500);
    expect(ok).toBe(false);
    expect(localStorage.getItem('manager_finance_security_deposits_records')).toBeNull();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });
});
