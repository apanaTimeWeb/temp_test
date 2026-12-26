// RESPONSIBILITY: Safe CSV buffer parsing and normalization helper for bulk renewal imports.
// FLOW: ManagerFinanceRenewalsService -> parseRenewalsCsvBuffer -> importRenewalsCsvTx

import {
  MANAGER_RENEWALS_LIMITS,
  MANAGER_RENEWALS_MODE_ALIASES,
  type ManagerRenewalsPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

export interface ParsedRenewalCsvRow {
  readonly rowNumber: number;
  readonly smartId: string;
  readonly amountPaidMinor: number | null;
  readonly paymentMode: ManagerRenewalsPaymentMode;
  readonly expiryDate: string | null;
  readonly remark: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function parseRenewalsCsvBuffer(buffer: Buffer | undefined): ParsedRenewalCsvRow[] {
  if (!buffer || buffer.length === 0) {
    throw new ManagerFinanceRenewalsValidationException('CSV file is empty or missing');
  }
  if (buffer.length > MANAGER_RENEWALS_LIMITS.IMPORT_MAX_BYTES) {
    throw new ManagerFinanceRenewalsValidationException('CSV file exceeds maximum size of 2 MB');
  }
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new ManagerFinanceRenewalsValidationException('CSV must contain a header row and at least one data row');
  }
  const headers = splitCsvLine(lines[0]).map(normalizeHeader);
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));
  const smartIdIdx = idx(['smartid', 'membercode', 'id', 'smartidcode']);
  if (smartIdIdx < 0) {
    throw new ManagerFinanceRenewalsValidationException('CSV must include a "Smart ID" or "memberCode" column');
  }
  const amountMinorIdx = idx(['amountpaidminor', 'amountminor', 'paidminor']);
  const amountRupeeIdx = idx(['amountpaid', 'amount', 'due', 'fee']);
  const modeIdx = idx(['paymentmode', 'mode']);
  const expiryIdx = idx(['expirydate', 'newexpirydate', 'expiry']);
  const remarkIdx = idx(['remark', 'notes', 'note']);

  return lines.slice(1, MANAGER_RENEWALS_LIMITS.IMPORT_MAX_ROWS + 1).map((line, i) => {
    const cols = splitCsvLine(line);
    const smartId = (cols[smartIdIdx] ?? '').replace(/^[=+\-@\t\r]+/, '').trim();
    const rawMinor = amountMinorIdx >= 0 ? cols[amountMinorIdx] : '';
    const rawRupee = amountRupeeIdx >= 0 ? cols[amountRupeeIdx] : '';
    let amountPaidMinor: number | null = null;
    if (rawMinor && Number.isFinite(Number(rawMinor)) && Number(rawMinor) > 0) {
      amountPaidMinor = Math.min(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR, Math.round(Number(rawMinor)));
    } else if (rawRupee && Number.isFinite(Number(rawRupee)) && Number(rawRupee) > 0) {
      amountPaidMinor = Math.min(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR, Math.round(Number(rawRupee) * 100));
    }
    const modeKey = (modeIdx >= 0 ? (cols[modeIdx] ?? '') : '').trim().toUpperCase();
    const paymentMode = MANAGER_RENEWALS_MODE_ALIASES[modeKey] ?? 'CASH';
    const rawExpiry = (expiryIdx >= 0 ? (cols[expiryIdx] ?? '') : '').trim();
    const expiryDate = ISO_DATE_RE.test(rawExpiry) ? rawExpiry : null;
    const remark = (remarkIdx >= 0 ? (cols[remarkIdx] ?? '') : '').replace(/^[=+\-@\t\r]+/, '').trim().slice(0, MANAGER_RENEWALS_LIMITS.REMARK_MAX) || 'Bulk CSV renewal import';
    return { rowNumber: i + 2, smartId, amountPaidMinor, paymentMode, expiryDate, remark };
  });
}
