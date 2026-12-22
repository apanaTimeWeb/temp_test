import { sanitizeManagerTrustScoresCsvCell } from '@/app/frontend_manager/manager_finance/finance_trust_scores/utils/ManagerFinanceTrustScoresCsv';

export interface TrustScoreCsvRow {
  rank: number;
  studentName: string;
  smartId: string;
  shift: string;
  trustScore: number;
  totalPromises: number;
  timesChanged: number;
  fulfilledCount: number;
  badge: string;
}

/**
 * Exports sorted student trust scores to a UTF-8 BOM CSV file download.
 */
export function exportTrustScoresCsv(
  rows: readonly TrustScoreCsvRow[],
  shiftLabels: Record<string, string>,
): void {
  const headers = ['Rank', 'Student Name', 'Smart ID', 'Shift', 'Trust Score', 'Total Promises', 'Times Changed', 'Fulfilled Count', 'Reliability Badge'];
  const csvLines = [headers.join(',')];
  for (const s of rows) {
    csvLines.push([
      sanitizeManagerTrustScoresCsvCell(String(s.rank)),
      sanitizeManagerTrustScoresCsvCell(s.studentName),
      sanitizeManagerTrustScoresCsvCell(s.smartId),
      sanitizeManagerTrustScoresCsvCell(shiftLabels[s.shift] ?? s.shift),
      sanitizeManagerTrustScoresCsvCell(String(s.trustScore)),
      sanitizeManagerTrustScoresCsvCell(String(s.totalPromises)),
      sanitizeManagerTrustScoresCsvCell(String(s.timesChanged)),
      sanitizeManagerTrustScoresCsvCell(String(s.fulfilledCount)),
      sanitizeManagerTrustScoresCsvCell(s.badge),
    ].join(','));
  }
  const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `manager_trust_scores_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Resolves a localized trust-scores error key from backend errorCode or HTTP status.
 */
export function resolveTrustScoresErrorKey(
  statusCode?: number,
  errorCode?: string,
): 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'RATE_LIMITED' | 'SERVER_ERROR' | 'LOAD_FAILED' {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === 401 || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === 403 || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === 404 || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === 409 || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === 429 || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) {
    return 'SERVER_ERROR';
  }
  return 'LOAD_FAILED';
}
