// RESPONSIBILITY: Safe CSV buffer parsing and strict row validation helper for bulk renewal imports.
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
  readonly validationError?: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL_MAJOR_RE = /^\d+(?:\.(\d{1,2}))?$/;

function parseMajorDecimalToMinor(raw: string): number | null {
  const cleaned = raw.trim();
  const match = DECIMAL_MAJOR_RE.exec(cleaned);
  if (!match) return null;
  const [wholePart, fracPart = ''] = cleaned.split('.');
  const minorBig = BigInt(wholePart) * 100n + BigInt(fracPart.padEnd(2, '0'));
  if (minorBig < 0n || minorBig > BigInt(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR)) return null;
  if (minorBig > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(minorBig);
}

export function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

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
  const dataLines = lines.slice(1);
  if (dataLines.length > MANAGER_RENEWALS_LIMITS.IMPORT_MAX_ROWS) {
    throw new ManagerFinanceRenewalsValidationException(
      `CSV contains ${dataLines.length} rows; maximum allowed is ${MANAGER_RENEWALS_LIMITS.IMPORT_MAX_ROWS}`,
    );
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

  return dataLines.map((line, i) => {
    const cols = splitCsvLine(line);
    const smartId = (cols[smartIdIdx] ?? '').replace(/^[=+\-@\t\r]+/, '').trim();
    const rawMinor = (amountMinorIdx >= 0 ? cols[amountMinorIdx] : '').trim();
    const rawRupee = (amountRupeeIdx >= 0 ? cols[amountRupeeIdx] : '').trim();
    const errors: string[] = [];

    let amountPaidMinor: number | null = null;
    if (rawMinor !== '') {
      const parsed = Number(rawMinor);
      if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0 || parsed > MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR) {
        errors.push(`Invalid amountPaidMinor "${rawMinor}"`);
      } else {
        amountPaidMinor = parsed;
      }
    } else if (rawRupee !== '') {
      const minor = parseMajorDecimalToMinor(rawRupee);
      if (minor === null) {
        errors.push(`Invalid amount "${rawRupee}"`);
      } else {
        amountPaidMinor = minor;
      }
    }

    const modeKey = (modeIdx >= 0 ? (cols[modeIdx] ?? '') : '').trim().toUpperCase();
    let paymentMode: ManagerRenewalsPaymentMode = 'CASH';
    if (modeKey !== '') {
      const mapped = MANAGER_RENEWALS_MODE_ALIASES[modeKey];
      if (!mapped) {
        errors.push(`Unsupported payment mode "${modeKey}"`);
      } else {
        paymentMode = mapped;
      }
    }

    const rawExpiry = (expiryIdx >= 0 ? (cols[expiryIdx] ?? '') : '').trim();
    let expiryDate: string | null = null;
    if (rawExpiry !== '') {
      if (!isValidIsoCalendarDate(rawExpiry)) {
        errors.push(`Invalid calendar expiryDate "${rawExpiry}"`);
      } else {
        expiryDate = rawExpiry;
      }
    }

    const remark = (remarkIdx >= 0 ? (cols[remarkIdx] ?? '') : '').replace(/^[=+\-@\t\r]+/, '').trim().slice(0, MANAGER_RENEWALS_LIMITS.REMARK_MAX) || 'Bulk CSV renewal import';
    return {
      rowNumber: i + 2,
      smartId,
      amountPaidMinor,
      paymentMode,
      expiryDate,
      remark,
      ...(errors.length > 0 ? { validationError: errors.join('; ') } : {}),
    };
  });
}
