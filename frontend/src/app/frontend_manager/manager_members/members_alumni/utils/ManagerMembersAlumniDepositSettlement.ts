import { MANAGER_MEMBERS_ALUMNI_ROUTES } from '@/app/frontend_manager/manager_members/members_alumni/config/manager_members_alumni.url_config';
import { parseAlumniRupeesToMinor } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniMoney';

export interface MemberDepositSettlementInfo {
  hasHeldDeposit: boolean;
  amount: number;
  amountMinor?: number;
  depositId?: string | number;
  receiptNumber?: string;
  status: 'Held' | 'Refunded' | 'Settled' | 'No Deposit';
}

export function formatAlumniCurrency(amount: number, currency = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency.trim().toUpperCase() || 'INR',
      maximumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export const formatAlumniInr = (rupees: number): string => formatAlumniCurrency(rupees, 'INR');
const DECIMAL_FMT = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formatAlumniDecimal = (val: number): string => DECIMAL_FMT.format(Number.isFinite(val) ? val : 0);

/** Derives deposit state strictly from authoritative server member data (zero localStorage or hardcoded fallbacks). */
export function checkMemberDepositSettlement(
  student: { id?: string; smartId?: string; securityDeposit?: number; securityDepositMinor?: number } | null,
): MemberDepositSettlementInfo {
  if (!student) return { hasHeldDeposit: false, amount: 0, status: 'No Deposit' };
  if (typeof student.securityDepositMinor === 'number' && student.securityDepositMinor > 0) {
    return {
      hasHeldDeposit: true,
      amount: student.securityDepositMinor / 100,
      amountMinor: student.securityDepositMinor,
      status: 'Held',
    };
  }
  if (typeof student.securityDeposit === 'number' && student.securityDeposit > 0) {
    return {
      hasHeldDeposit: true,
      amount: student.securityDeposit,
      amountMinor: parseAlumniRupeesToMinor(student.securityDeposit),
      status: 'Held',
    };
  }
  return { hasHeldDeposit: false, amount: 0, status: 'No Deposit' };
}

/** Builds finance security deposits link using non-PII member UUID only (zero name/phone in URL). */
export function getDepositSettlementFinanceUrl(memberId?: string): string {
  const params = new URLSearchParams();
  if (memberId?.trim()) params.set('memberId', memberId.trim());
  const qs = params.toString();
  return `${MANAGER_MEMBERS_ALUMNI_ROUTES.FINANCE_SECURITY_DEPOSITS}${qs ? `?${qs}` : ''}`;
}

/** No-op compatibility wrapper; authoritative deposit refunds execute in PostgreSQL inside archiveMemberAsAlumni. */
export function settleAndRefundDepositInLedger(
  _student: { id?: string; smartId?: string; name: string; phone?: string; joinDate?: string },
  _refundAmount: number,
  _notes?: string,
  _refundDate?: string,
): boolean {
  return false;
}
