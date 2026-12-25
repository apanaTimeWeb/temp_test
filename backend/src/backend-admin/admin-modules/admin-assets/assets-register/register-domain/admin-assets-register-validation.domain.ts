// RESPONSIBILITY: Pure validation helpers for assets register DTOs, calendar dates, and PG BIGINT bounds.
// FLOW: AdminAssetsRegisterService -> admin-assets-register-validation.domain.ts -> typed errors

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import {
  AdminAssetsRegisterValidationException,
  type AdminAssetsRegisterFieldError,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import {
  isValidCalendarDate,
  isValidNonNegativePgBigInt,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';

function flattenValidationErrors(errors: ValidationError[], prefix = ''): AdminAssetsRegisterFieldError[] {
  const out: AdminAssetsRegisterFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) {
        out.push({ field, message });
      }
    }
    if (err.children && err.children.length > 0) {
      out.push(...flattenValidationErrors(err.children, field));
    }
  }
  return out;
}

export function validateAssetDto<T extends object>(cls: new () => T, rawInput: unknown): T {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new AdminAssetsRegisterValidationException('Invalid payload', [{ field: 'body', message: 'Expected JSON object' }]);
  }
  const dto = plainToInstance(cls, rawInput);
  const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length > 0) {
    const fieldErrors = flattenValidationErrors(errors);
    throw new AdminAssetsRegisterValidationException('Validation failed', fieldErrors);
  }
  return dto;
}

export function validateAssetDatesAndMoney(fields: {
  purchaseDate?: string;
  warrantyExpiryDate?: string;
  amcExpiryDate?: string;
  lastServiceDate?: string;
  nextScheduledServiceDate?: string;
  purchaseCostMinor?: string;
  currentBookValueMinor?: string;
}): void {
  const errs: AdminAssetsRegisterFieldError[] = [];
  const datePairs: Array<[string, string | undefined]> = [
    ['purchaseDate', fields.purchaseDate],
    ['warrantyExpiryDate', fields.warrantyExpiryDate],
    ['amcExpiryDate', fields.amcExpiryDate],
    ['lastServiceDate', fields.lastServiceDate],
    ['nextScheduledServiceDate', fields.nextScheduledServiceDate],
  ];
  for (const [field, val] of datePairs) {
    if (val !== undefined && !isValidCalendarDate(val)) {
      errs.push({ field, message: `${field} must be a valid calendar date (YYYY-MM-DD)` });
    }
  }
  if (fields.lastServiceDate && fields.nextScheduledServiceDate && fields.lastServiceDate > fields.nextScheduledServiceDate) {
    errs.push({ field: 'nextScheduledServiceDate', message: 'nextScheduledServiceDate cannot be before lastServiceDate' });
  }
  if (fields.purchaseDate && fields.warrantyExpiryDate && fields.warrantyExpiryDate < fields.purchaseDate) {
    errs.push({ field: 'warrantyExpiryDate', message: 'warrantyExpiryDate cannot be before purchaseDate' });
  }
  if (fields.purchaseCostMinor !== undefined && !isValidNonNegativePgBigInt(fields.purchaseCostMinor)) {
    errs.push({ field: 'purchaseCostMinor', message: 'purchaseCostMinor must be a non-negative BIGINT integer string' });
  }
  if (fields.currentBookValueMinor !== undefined && !isValidNonNegativePgBigInt(fields.currentBookValueMinor)) {
    errs.push({ field: 'currentBookValueMinor', message: 'currentBookValueMinor must be a non-negative BIGINT integer string' });
  }
  if (
    fields.purchaseCostMinor !== undefined &&
    fields.currentBookValueMinor !== undefined &&
    isValidNonNegativePgBigInt(fields.purchaseCostMinor) &&
    isValidNonNegativePgBigInt(fields.currentBookValueMinor) &&
    BigInt(fields.currentBookValueMinor) > BigInt(fields.purchaseCostMinor)
  ) {
    errs.push({ field: 'currentBookValueMinor', message: 'currentBookValueMinor cannot exceed purchaseCostMinor' });
  }
  if (errs.length > 0) {
    throw new AdminAssetsRegisterValidationException('Validation failed', errs);
  }
}
