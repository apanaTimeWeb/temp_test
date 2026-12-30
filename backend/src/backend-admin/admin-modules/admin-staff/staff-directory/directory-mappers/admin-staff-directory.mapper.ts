// RESPONSIBILITY: Pure mapper and PG error code extractor for admin_staff rows.
// FLOW: read/write repositories | service -> admin-staff-directory.mapper.ts -> domain models

import { ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import type {
  AdminStaffAccountStatus,
  AdminStaffBankDetailsDomain,
  AdminStaffDirectoryDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

export interface AdminStaffSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  master_user_id: string | null;
  branch_manager_assignment_id: string | null;
  staff_code: string | null;
  name: string;
  username: string;
  email: string;
  phone: string;
  role_label: string;
  status: string;
  base_salary_minor: string;
  currency: string;
  last_active_at: Date | string | null;
  bank_details: AdminStaffBankDetailsDomain | null;
  upi_id?: string | null;
  photo_storage_key?: string | null;
  revision: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export function extractStaffPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

export function mapAdminStaffRowToDomain(row: AdminStaffSqlRow): AdminStaffDirectoryDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    masterUserId: row.master_user_id,
    branchManagerAssignmentId: row.branch_manager_assignment_id,
    staffCode: row.staff_code,
    name: row.name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    roleLabel: row.role_label,
    status: row.status as AdminStaffAccountStatus,
    baseSalaryMinor: String(row.base_salary_minor ?? '0'),
    currency: row.currency ?? ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY,
    lastActiveAt: row.last_active_at
      ? row.last_active_at instanceof Date ? row.last_active_at.toISOString() : String(row.last_active_at)
      : null,
    bankDetails: row.bank_details
      ? (row.upi_id && !row.bank_details.upiId ? { ...row.bank_details, upiId: row.upi_id } : row.bank_details)
      : (row.upi_id ? { upiId: row.upi_id } : null),
    photoUrl: row.photo_storage_key ? `/api/v1/admin/staff_users/${encodeURIComponent(row.id)}/photo` : null,
    revision: Number(row.revision ?? 1),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
