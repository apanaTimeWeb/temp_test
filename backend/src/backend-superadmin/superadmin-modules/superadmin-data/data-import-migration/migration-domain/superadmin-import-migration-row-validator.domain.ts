// RESPONSIBILITY: Pure framework-free row validation rules for superadmin-import-migration preflight checks.
// FLOW: SuperadminImportMigrationService -> validateParsedRows -> validation issues and counts

import type { ImportValidationIssueRecord } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParsedRowsValidationSummary {
  readonly issues: readonly ImportValidationIssueRecord[];
  readonly validRows: number;
  readonly invalidRows: number;
  readonly duplicateRows: number;
}

/** Validates uploaded migration rows and computes exact non-overlapping valid/invalid/duplicate counts. */
export function validateParsedRows(
  entityType: string,
  rows: readonly Record<string, unknown>[],
): ParsedRowsValidationSummary {
  const issues: ImportValidationIssueRecord[] = [];
  const seenIdentifiers = new Set<string>();
  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    let rowHasError = false;
    let rowHasDuplicate = false;

    const emailVal = String(row.email ?? row.Email ?? '').trim();
    const codeVal = String(
      row.membership_code ?? row.member_code ?? row.patron_code ?? row.seat_code ?? row.code ?? row.id ?? '',
    ).trim();
    const nameVal = String(row.name ?? row.full_name ?? row.patron_name ?? row.label ?? '').trim();
    const amountVal = row.amount ?? row.fine_amount ?? row.fee_amount;

    if ((entityType === 'PATRONS' || entityType === 'MEMBERS') && !nameVal && !emailVal && !codeVal) {
      rowHasError = true;
      issues.push({
        rowNumber,
        field: 'record',
        message: 'Patron row is missing identifying fields (name, email, or membership_code)',
        severity: 'ERROR',
        errorCode: 'MISSING_PATRON_FIELDS',
      });
    }

    if (emailVal && !EMAIL_REGEX.test(emailVal)) {
      rowHasError = true;
      issues.push({
        rowNumber,
        field: 'email',
        message: `Invalid email format: ${emailVal}`,
        severity: 'ERROR',
        errorCode: 'INVALID_EMAIL',
      });
    }

    if ((entityType === 'SEATS_LOCKERS_INVENTORY' || entityType === 'SEATS') && !codeVal && !nameVal) {
      rowHasError = true;
      issues.push({
        rowNumber,
        field: 'seat_code',
        message: 'Seat or locker row requires a seat_code / code / label identifier',
        severity: 'ERROR',
        errorCode: 'MISSING_SEAT_CODE',
      });
    }

    if (entityType === 'FINES_FEES' && amountVal !== undefined && amountVal !== null && String(amountVal).trim() !== '') {
      const numeric = Number(amountVal);
      if (!Number.isFinite(numeric) || numeric < 0) {
        rowHasError = true;
        issues.push({
          rowNumber,
          field: 'amount',
          message: `Fine amount must be a non-negative number (received "${String(amountVal)}")`,
          severity: 'ERROR',
          errorCode: 'INVALID_AMOUNT',
        });
      }
    }

    const dedupeKey = (codeVal || emailVal).toLowerCase();
    if (dedupeKey) {
      if (seenIdentifiers.has(dedupeKey)) {
        rowHasDuplicate = true;
        duplicateRows += 1;
        issues.push({
          rowNumber,
          field: codeVal ? 'identifier' : 'email',
          message: `Duplicate identifier "${codeVal || emailVal}" detected inside migration file`,
          severity: 'DUPLICATE',
          errorCode: 'DUPLICATE_ROW',
          duplicateIdentifier: codeVal || emailVal,
        });
      } else {
        seenIdentifiers.add(dedupeKey);
      }
    }

    if (rowHasError) {
      invalidRows += 1;
    } else if (!rowHasDuplicate) {
      validRows += 1;
    }
  });

  return { issues, validRows, invalidRows, duplicateRows };
}
