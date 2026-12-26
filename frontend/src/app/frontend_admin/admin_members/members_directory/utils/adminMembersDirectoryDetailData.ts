export type WaiverCategory = 'EWS_ASSISTANCE' | 'MERIT_SCHOLARSHIP' | 'LATE_FEE_WAIVER' | 'SPECIAL_ADMIN_DISCRETION';

export interface MemberPaymentRecord {
  id: string;
  date: string;
  title: string;
  amount: string;
  mode: string;
  ref: string;
  status: string;
  isWaiver: boolean;
  category: string;
  reason: string;
  planName?: string | null;
  shiftName?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
}

export function formatHistoricalPaymentPeriod(
  periodStart?: string | null,
  periodEnd?: string | null,
): string {
  const start = typeof periodStart === 'string' && periodStart.trim().length > 0 ? periodStart.trim() : null;
  const end = typeof periodEnd === 'string' && periodEnd.trim().length > 0 ? periodEnd.trim() : null;
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} – —`;
  if (end) return `— – ${end}`;
  return '—';
}

export interface WaiverSlipPreview {
  id: string;
  date: string;
  title: string;
  amount: string;
  category: string;
  reason: string;
}

export interface ReceiptPreview {
  id: string;
  date: string;
  title: string;
  amount: string;
  mode: string;
  ref: string;
}

export interface DocPreview {
  type: string;
  number: string;
  fileName: string;
  fileUrl?: string;
  note?: string;
}

export const WAIVER_CATEGORY_LABELS: Record<WaiverCategory, string> = {
  EWS_ASSISTANCE: 'EWS Financial Concession',
  MERIT_SCHOLARSHIP: 'Merit Scholarship Concession',
  LATE_FEE_WAIVER: 'Late Fee Penalty Waive-Off',
  SPECIAL_ADMIN_DISCRETION: 'Admin Discretion Discount',
};
