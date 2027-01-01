import type { AdminFinanceRefundApiRecord } from '@/app/frontend_admin/admin_finance/finance_refunds/schemas/AdminFinanceRefundsSchema';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import {
  formatRefundMajorAmount,
  matchesAdminFinanceRefundDateRange,
  resolveRefundMajorAmount,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';

export function escapeRefundHtml(value: string | number | undefined): string {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function mapAdminFinanceRefund(record: AdminFinanceRefundApiRecord): AdminFinanceRefund {
  const rec = record as Record<string, unknown>;
  const pickStr = (a: string, b?: string) => (typeof rec[a] === 'string' ? (rec[a] as string) : b && typeof rec[b] === 'string' ? (rec[b] as string) : undefined);
  return {
    id: record.id, studentName: record.studentName, smartId: record.smartId ?? pickStr('smartId') ?? '—',
    exitDate: record.exitDate, depositHeld: record.depositHeld, deductionAmount: record.deductionAmount, netRefund: record.netRefund,
    currencyCode: record.currencyCode ?? 'INR', amountUnit: record.amountUnit ?? 'major', status: record.status,
    processedDate: record.processedDate, paymentMethod: record.paymentMethod, rejectionReason: record.rejectionReason,
    branchName: pickStr('branchName'), branchId: pickStr('branchId'),
    studentPhone: pickStr('studentPhone', 'phone'), studentEmail: pickStr('studentEmail', 'email'), createdAt: pickStr('createdAt'),
    transactionUtr: pickStr('transactionUtr', 'transaction_utr'), beneficiaryAccount: pickStr('beneficiaryAccount', 'beneficiary_account'),
    receiptNumber: pickStr('receiptNumber', 'receipt_number'), disbursedAt: pickStr('disbursedAt', 'disbursed_at'), disbursedBy: pickStr('disbursedBy', 'disbursed_by'),
    paymentId: pickStr('paymentId', 'payment_id') ?? null, securityDepositId: pickStr('securityDepositId', 'security_deposit_id') ?? null,
  };
}

export function buildRefundNotificationMessage(refund: AdminFinanceRefund, detailed = false): string {
  const netMajor = resolveRefundMajorAmount(refund.netRefund, refund.currencyCode, refund.amountUnit ?? 'major');
  const formattedNet = formatRefundMajorAmount(netMajor, refund.currencyCode ?? 'INR');
  const isFeeRefund = Boolean(refund.paymentId && !refund.securityDepositId);
  const refundKind = isFeeRefund ? 'fee refund' : 'security deposit refund';
  const metaParts: string[] = [];
  if (refund.smartId && refund.smartId !== '—') metaParts.push(`ID: ${refund.smartId}`);
  if (refund.branchName) metaParts.push(`Branch: ${refund.branchName}`);
  const metaSuffix = metaParts.length > 0 ? ` (${metaParts.join(', ')})` : '';
  if (refund.status === 'approved') {
    return `Dear ${refund.studentName}${metaSuffix}, your Smart Library ${refundKind} of ${formattedNet} has been APPROVED! ${detailed ? 'Disbursement method' : 'Method'}: ${refund.paymentMethod || 'UPI/Bank'}. Ref: ${refund.id}.`;
  }
  if (refund.status === 'rejected') {
    return `Dear ${refund.studentName}${metaSuffix}, your${detailed ? ' Smart Library' : ''} ${refundKind} request has been REJECTED. Reason: ${refund.rejectionReason || (detailed ? 'Pending damages or dues' : 'Pending damages/dues')}. Ref: ${refund.id}.`;
  }
  if (detailed && refund.status === 'processed') {
    const receiptLabel = refund.receiptNumber ? ` Receipt No: ${refund.receiptNumber}.` : '';
    const utrLabel = refund.transactionUtr ? ` Transaction UTR: ${refund.transactionUtr}.` : '';
    return `Dear ${refund.studentName}${metaSuffix}, your Smart Library ${refundKind} of ${formattedNet} has been DISBURSED via ${refund.paymentMethod || 'UPI/Bank'}!${utrLabel}${receiptLabel}`;
  }
  if (detailed) {
    return `Dear ${refund.studentName}${metaSuffix}, your Smart Library ${refundKind} request (Ref: ${refund.id}) is currently under review by Accounts.`;
  }
  return `Dear ${refund.studentName}${metaSuffix}, your ${refundKind} status is currently ${refund.status.toUpperCase()}. Net amount: ${formattedNet}. Ref: ${refund.id}.`;
}

export function getRefundTimeRangeLabel(timeRange: 'all' | 'today' | 'this_week' | 'this_month' | 'custom'): string {
  switch (timeRange) {
    case 'today': return 'Today';
    case 'this_week': return 'This Week';
    case 'this_month': return 'This Month';
    case 'custom': return 'Custom Range';
    default: return 'All Time';
  }
}

export function filterRefundsByScope(
  refunds: AdminFinanceRefund[],
  opts: {
    selectedBranchId: string;
    selectedBranch: { id?: string; name?: string; code?: string } | null;
    isAllBranches: boolean;
    timeRange: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
    customStartDate?: string;
    customEndDate?: string;
    statusFilter: 'all' | AdminFinanceRefund['status'];
    search: string;
  },
): { timeFiltered: AdminFinanceRefund[]; filtered: AdminFinanceRefund[] } {
  const { selectedBranchId, selectedBranch, isAllBranches, timeRange, customStartDate, customEndDate, statusFilter, search } = opts;
  const branchFiltered = isAllBranches || selectedBranchId.toUpperCase() === 'ALL' || !selectedBranch
    ? refunds
    : refunds.filter((r) => {
        if (r.branchId) return r.branchId.toLowerCase() === selectedBranchId.toLowerCase();
        if (!r.branchName) return false;
        const bName = r.branchName.toLowerCase().trim();
        const sName = (selectedBranch.name ?? '').toLowerCase().trim();
        const sCode = (selectedBranch.code ?? '').toLowerCase().trim();
        const sId = (selectedBranch.id ?? '').toLowerCase().trim();
        return (Boolean(sName) && (bName.includes(sName) || sName.includes(bName))) || (Boolean(sCode) && bName === sCode) || (Boolean(sId) && bName === sId);
      });
  const timeFiltered = branchFiltered.filter((r) =>
    matchesAdminFinanceRefundDateRange(r.processedDate ?? r.exitDate ?? r.createdAt, timeRange, customStartDate, customEndDate),
  );
  const q = search.trim().toLowerCase();
  const filtered = timeFiltered.filter((refund) => {
    if (statusFilter !== 'all' && refund.status !== statusFilter) return false;
    if (!q) return true;
    return (
      refund.studentName.toLowerCase().includes(q) ||
      refund.smartId.toLowerCase().includes(q) ||
      (refund.branchName ? refund.branchName.toLowerCase().includes(q) : false) ||
      (refund.paymentMethod ? refund.paymentMethod.toLowerCase().includes(q) : false)
    );
  });
  return { timeFiltered, filtered };
}
