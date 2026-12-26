// RESPONSIBILITY: Local helpers for masked staff audit snapshots, privileged roleLabel blocking, and safe IP normalization (AD-U28-B16).
// FLOW: AdminStaffDirectoryService -> admin-staff-directory-audit.helper.ts

import { isIP } from 'node:net';

import { ADMIN_STAFF_FORBIDDEN_ROLE_LABELS } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import { AdminStaffDirectoryValidationException } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { AdminStaffBankDetailsDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

const FORBIDDEN_ROLE_LABEL_SET = new Set<string>(ADMIN_STAFF_FORBIDDEN_ROLE_LABELS);

/** Rejects privileged platform/owner role labels to prevent visual role spoofing. */
export function assertSafeStaffRoleLabel(roleLabel: string): string {
  const trimmed = roleLabel.trim();
  const normalized = trimmed.toUpperCase().replace(/[\s-]+/g, '_');
  if (!trimmed) {
    throw new AdminStaffDirectoryValidationException('roleLabel cannot be blank', {
      roleLabel: ['roleLabel cannot be blank'],
    });
  }
  if (FORBIDDEN_ROLE_LABEL_SET.has(normalized) || FORBIDDEN_ROLE_LABEL_SET.has(trimmed.toUpperCase())) {
    throw new AdminStaffDirectoryValidationException(
      `roleLabel "${trimmed}" is reserved and cannot be assigned to staff`,
      { roleLabel: ['Reserved privileged role label is not allowed'] },
    );
  }
  return trimmed;
}

/** Validates and returns an IPv4/IPv6 literal suitable for PG inet, or null. */
export function normalizeAuditIpAddress(raw?: string | null): string | null {
  if (!raw) return null;
  const candidate = raw.split(',')[0]?.trim().replace(/^::ffff:/i, '');
  if (!candidate) return null;
  return isIP(candidate) > 0 ? candidate : null;
}

/** Masks bank details for immutable audit evidence without ever storing raw account numbers. */
export function maskBankDetailsForAudit(
  bank?: AdminStaffBankDetailsDomain | Record<string, unknown> | null,
): Record<string, string | null> | null {
  if (!bank || typeof bank !== 'object') return null;
  const rawAcct = typeof bank.accountNoMasked === 'string' ? bank.accountNoMasked.trim() : '';
  const tail = rawAcct ? rawAcct.replace(/[^A-Za-z0-9]/g, '').slice(-4) : '';
  return {
    accountNoMasked: tail ? `XXXX${tail}` : null,
    ifsc: typeof bank.ifsc === 'string' ? bank.ifsc.trim() || null : null,
    bankName: typeof bank.bankName === 'string' ? bank.bankName.trim() || null : null,
  };
}

/** Builds a consistent masked audit snapshot of mutable staff profile fields. */
export function buildStaffAuditSnapshot(input: {
  branchId: string;
  name: string;
  phone: string;
  roleLabel: string;
  status: string;
  baseSalaryMinor: string;
  currency: string;
  bankDetails?: AdminStaffBankDetailsDomain | Record<string, unknown> | null;
}): Record<string, unknown> {
  return {
    branchId: input.branchId,
    name: input.name,
    phone: input.phone,
    roleLabel: input.roleLabel,
    status: input.status,
    baseSalaryMinor: String(input.baseSalaryMinor ?? '0'),
    currency: input.currency,
    bankDetails: maskBankDetailsForAudit(input.bankDetails),
  };
}
