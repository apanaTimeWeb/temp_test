import { MANAGER_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import { formatDirectoryLocalIsoDate } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';

export interface MemberDepositSettlementInfo {
  hasHeldDeposit: boolean;
  amount: number;
  depositId?: string | number;
  receiptNumber?: string;
  status: 'Held' | 'Refunded' | 'Settled' | 'No Deposit';
}

const INR_RUPEES_FORMATTER = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatDirectoryInrRupees = (rupees: number): string => INR_RUPEES_FORMATTER.format(rupees);
const cleanDigits = (val: string | null | undefined): string => (val || '').replace(/\D/g, '').slice(-10);

/** Derives deposit status strictly from authoritative member data (zero browserStorage or hardcoded ₹500 fallback). */
export function checkMemberDepositSettlement(
  student: { id?: string; smartId?: string; name?: string; phone?: string; locker?: string; securityDeposit?: number } | null
): MemberDepositSettlementInfo {
  if (!student) return { hasHeldDeposit: false, amount: 0, status: 'No Deposit' };
  if (typeof student.securityDeposit === 'number' && student.securityDeposit > 0) {
    return { hasHeldDeposit: true, amount: student.securityDeposit, status: 'Held' };
  }
  return { hasHeldDeposit: false, amount: 0, status: 'No Deposit' };
}

export function getDepositSettlementFinanceUrl(studentName: string, phone?: string): string {
  const params = new URLSearchParams();
  if (studentName) params.set('name', studentName.trim());
  const digits = phone ? cleanDigits(phone) : '';
  if (digits.length === 10) params.set('phone', digits);
  return `${MANAGER_MEMBERS_DIRECTORY_ROUTES.securityDeposits}?${params.toString()}`;
}

/** No-op compatibility wrapper; authoritative deposit refunds are persisted in PostgreSQL via finance_security_deposits. */
export function settleAndRefundDepositInLedger(
  _student: { id?: string; smartId?: string; name: string; phone?: string; joinDate?: string },
  _refundAmount: number,
  _notes?: string,
  _refundDate?: string,
): boolean {
  void formatDirectoryLocalIsoDate;
  return false;
}
