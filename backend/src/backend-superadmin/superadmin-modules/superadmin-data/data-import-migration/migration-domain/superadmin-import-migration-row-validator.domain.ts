// RESPONSIBILITY: Pure framework-free row validation rules for Reading Room import-migration preflight checks (with DB duplicate detection).
// FLOW: SuperadminImportMigrationService -> validateParsedRows -> validation issues and counts

import type { ImportValidationIssueRecord } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SEAT_STATUSES = new Set(['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN']);
const LOCKER_STATUSES = new Set(['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN']);
const MEMBER_STATUSES = new Set(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING']);
const FEE_STATUSES = new Set(['PAID', 'DUE']);
const PAYMENT_MODES = new Set(['CASH', 'UPI', 'CARD', 'BANK']);
const PAYMENT_STATUSES = new Set(['PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED']);

export interface ParsedRowsValidationSummary {
  readonly issues: readonly ImportValidationIssueRecord[];
  readonly validRows: number;
  readonly invalidRows: number;
  readonly duplicateRows: number;
}

export interface ExistingIdentifiers {
  readonly fileKeys?: ReadonlySet<string>;
  readonly dbKeys: ReadonlySet<string>;
  readonly memberRefs?: ReadonlySet<string>;
}

export const str = (v: unknown): string => String(v ?? '').trim();

export function extractPrimaryIdentifier(entityType: string, row: Record<string, unknown>): { field: string; key: string; raw: string } | null {
  if (entityType === 'MEMBERS') {
    const email = str(row.email ?? row.Email);
    return email ? { field: 'email', key: email.toLowerCase(), raw: email } : null;
  }
  if (entityType === 'SEATS') {
    const code = str(row.seat_code ?? row.seatCode ?? row.code);
    return code ? { field: 'seat_code', key: code.toLowerCase(), raw: code } : null;
  }
  if (entityType === 'LOCKERS') {
    const code = str(row.locker_code ?? row.lockerCode ?? row.code);
    return code ? { field: 'locker_code', key: code.toLowerCase(), raw: code } : null;
  }
  if (entityType === 'PAYMENTS') {
    const receipt = str(row.receipt_number ?? row.receiptNumber);
    return receipt ? { field: 'receipt_number', key: receipt.toLowerCase(), raw: receipt } : null;
  }
  return null;
}

function validateMemberRow(row: Record<string, unknown>, rowNumber: number, push: (i: ImportValidationIssueRecord) => void): void {
  const name = str(row.name ?? row.full_name);
  const email = str(row.email ?? row.Email);
  const phone = str(row.phone ?? row.phone_number);
  const joinDate = str(row.join_date ?? row.joinDate);
  const expiryDate = str(row.expiry_date ?? row.expiryDate);
  const status = str(row.status).toUpperCase();
  const feeStatus = str(row.fee_status ?? row.feeStatus).toUpperCase();
  if (!name) push({ rowNumber, field: 'name', message: 'Member name is required', severity: 'ERROR', errorCode: 'MISSING_NAME' });
  if (!email || !EMAIL_RE.test(email)) push({ rowNumber, field: 'email', message: `Valid email is required (received "${email}")`, severity: 'ERROR', errorCode: 'INVALID_EMAIL' });
  if (!phone || phone.replace(/\D/g, '').length < 7) push({ rowNumber, field: 'phone', message: 'Valid phone number (min 7 digits) is required', severity: 'ERROR', errorCode: 'INVALID_PHONE' });
  if (!DATE_RE.test(joinDate)) push({ rowNumber, field: 'join_date', message: 'join_date must be YYYY-MM-DD', severity: 'ERROR', errorCode: 'INVALID_JOIN_DATE' });
  if (!DATE_RE.test(expiryDate)) push({ rowNumber, field: 'expiry_date', message: 'expiry_date must be YYYY-MM-DD', severity: 'ERROR', errorCode: 'INVALID_EXPIRY_DATE' });
  if (DATE_RE.test(joinDate) && DATE_RE.test(expiryDate) && expiryDate < joinDate) push({ rowNumber, field: 'expiry_date', message: 'expiry_date cannot be before join_date', severity: 'ERROR', errorCode: 'EXPIRY_BEFORE_JOIN' });
  if (status && !MEMBER_STATUSES.has(status)) push({ rowNumber, field: 'status', message: `Invalid member status "${status}"`, severity: 'ERROR', errorCode: 'INVALID_STATUS' });
  if (feeStatus && !FEE_STATUSES.has(feeStatus)) push({ rowNumber, field: 'fee_status', message: `Invalid fee_status "${feeStatus}"`, severity: 'ERROR', errorCode: 'INVALID_FEE_STATUS' });
}

function validatePaymentRow(row: Record<string, unknown>, rowNumber: number, memberRefs: ReadonlySet<string> | undefined, push: (i: ImportValidationIssueRecord) => void): void {
  const receipt = str(row.receipt_number ?? row.receiptNumber);
  const payDate = str(row.payment_date ?? row.paymentDate);
  const mode = str(row.mode).toUpperCase();
  const status = str(row.status).toUpperCase();
  const rawAmt = row.amount_minor ?? row.amountMinor ?? row.amount;
  const amount = Number(rawAmt);
  const memberRef = str(row.member_id ?? row.memberId ?? row.member_email ?? row.email ?? row.member_code ?? row.memberCode).toLowerCase();
  if (!receipt) push({ rowNumber, field: 'receipt_number', message: 'receipt_number is required', severity: 'ERROR', errorCode: 'MISSING_RECEIPT' });
  if (!DATE_RE.test(payDate)) push({ rowNumber, field: 'payment_date', message: 'payment_date must be YYYY-MM-DD', severity: 'ERROR', errorCode: 'INVALID_PAYMENT_DATE' });
  if (rawAmt === undefined || rawAmt === null || str(rawAmt) === '' || !Number.isFinite(amount) || amount < 0) push({ rowNumber, field: 'amount', message: `Non-negative amount or amount_minor required (received "${str(rawAmt)}")`, severity: 'ERROR', errorCode: 'INVALID_AMOUNT' });
  if (!PAYMENT_MODES.has(mode)) push({ rowNumber, field: 'mode', message: `mode must be one of CASH, UPI, CARD, BANK (received "${mode}")`, severity: 'ERROR', errorCode: 'INVALID_PAYMENT_MODE' });
  if (status && !PAYMENT_STATUSES.has(status)) push({ rowNumber, field: 'status', message: `Invalid payment status "${status}"`, severity: 'ERROR', errorCode: 'INVALID_PAYMENT_STATUS' });
  if (!memberRef) push({ rowNumber, field: 'member_ref', message: 'member_id, member_email/email, or member_code is required to link payment', severity: 'ERROR', errorCode: 'MISSING_MEMBER_REF' });
  else if (memberRefs && !memberRefs.has(memberRef)) push({ rowNumber, field: 'member_ref', message: `Referenced member "${memberRef}" was not found in target branch`, severity: 'ERROR', errorCode: 'MEMBER_NOT_FOUND' });
}

export function validateParsedRows(
  entityType: string,
  rows: readonly Record<string, unknown>[],
  existing: ExistingIdentifiers = { dbKeys: new Set() },
): ParsedRowsValidationSummary {
  const issues: ImportValidationIssueRecord[] = [];
  const seen = new Set<string>();
  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    let hasError = false;
    let hasDup = false;
    const pushError = (issue: ImportValidationIssueRecord) => {
      if (issue.severity === 'ERROR') hasError = true;
      issues.push(issue);
    };

    if (entityType === 'MEMBERS') validateMemberRow(row, rowNumber, pushError);
    else if (entityType === 'SEATS') {
      const code = str(row.seat_code ?? row.seatCode ?? row.code);
      const status = str(row.status).toUpperCase();
      if (!code) pushError({ rowNumber, field: 'seat_code', message: 'seat_code is required', severity: 'ERROR', errorCode: 'MISSING_SEAT_CODE' });
      if (status && !SEAT_STATUSES.has(status)) pushError({ rowNumber, field: 'status', message: `Invalid seat status "${status}"`, severity: 'ERROR', errorCode: 'INVALID_STATUS' });
    } else if (entityType === 'LOCKERS') {
      const code = str(row.locker_code ?? row.lockerCode ?? row.code);
      const status = str(row.status).toUpperCase();
      if (!code) pushError({ rowNumber, field: 'locker_code', message: 'locker_code is required', severity: 'ERROR', errorCode: 'MISSING_LOCKER_CODE' });
      if (status && !LOCKER_STATUSES.has(status)) pushError({ rowNumber, field: 'status', message: `Invalid locker status "${status}"`, severity: 'ERROR', errorCode: 'INVALID_STATUS' });
    } else if (entityType === 'PAYMENTS') validatePaymentRow(row, rowNumber, existing.memberRefs, pushError);

    const idInfo = extractPrimaryIdentifier(entityType, row);
    if (idInfo) {
      if (seen.has(idInfo.key)) {
        hasDup = true;
        duplicateRows += 1;
        issues.push({ rowNumber, field: idInfo.field, message: `Duplicate "${idInfo.raw}" inside uploaded file`, severity: 'DUPLICATE', errorCode: 'DUPLICATE_IN_FILE', duplicateIdentifier: idInfo.raw });
      } else if (existing.dbKeys.has(idInfo.key)) {
        hasDup = true;
        duplicateRows += 1;
        issues.push({ rowNumber, field: idInfo.field, message: `"${idInfo.raw}" already exists in target database`, severity: 'DUPLICATE', errorCode: 'DUPLICATE_IN_DB', duplicateIdentifier: idInfo.raw });
      } else {
        seen.add(idInfo.key);
      }
    }

    if (hasError) invalidRows += 1;
    else if (!hasDup) validRows += 1;
  });

  return { issues, validRows, invalidRows, duplicateRows };
}
