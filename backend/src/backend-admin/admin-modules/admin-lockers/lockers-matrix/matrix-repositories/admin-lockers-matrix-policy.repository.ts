// RESPONSIBILITY: Parameterized read/upsert SQL queries for admin_locker_policies.
// FLOW: AdminLockersMatrixRepository -> policy.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import { AdminLockersMatrixTransactionFailedException } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapLockerPolicyRow } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminLockerPolicyDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type {
  LockerPolicySqlRow,
  LockerPolicyUpsertInput,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

const POLICY_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  monthly_rent_minor::text AS monthly_rent_minor,
  security_deposit_minor::text AS security_deposit_minor,
  lost_key_fee_minor::text AS lost_key_fee_minor,
  late_fee_per_day_minor::text AS late_fee_per_day_minor,
  currency, updated_at`;

export async function queryLockerPolicy(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminLockerPolicyDomain> {
  const rows = (await manager.query(
    `SELECT ${POLICY_COLS}
       FROM public.admin_locker_policies
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND (($2::uuid IS NULL AND branch_id IS NULL) OR branch_id = $2::uuid OR branch_id IS NULL)
      ORDER BY CASE WHEN $2::uuid IS NOT NULL AND branch_id = $2::uuid THEN 0 ELSE 1 END, id DESC
      LIMIT 1`,
    [libraryId, branchId ?? null],
  )) as LockerPolicySqlRow[];

  if (rows[0]) return mapLockerPolicyRow(rows[0]);
  return {
    id: 'default',
    libraryId,
    branchId: branchId ?? null,
    monthlyRentMinor: '20000',
    securityDepositMinor: '50000',
    lostKeyFeeMinor: '15000',
    lateFeePerDayMinor: '2000',
    currency: ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY,
    updatedAt: new Date(0).toISOString(),
  };
}

export async function upsertLockerPolicyRecord(
  manager: EntityManager,
  libraryId: string,
  input: LockerPolicyUpsertInput,
): Promise<AdminLockerPolicyDomain> {
  const targetBranch = input.branchId ?? null;
  await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`locker_policy:${libraryId.toLowerCase()}:${targetBranch ?? 'default'}`]);
  const updated = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_locker_policies
          SET monthly_rent_minor = $3::bigint,
              security_deposit_minor = $4::bigint,
              lost_key_fee_minor = $5::bigint,
              late_fee_per_day_minor = $6::bigint,
              currency = $7,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid
          AND (($2::uuid IS NULL AND branch_id IS NULL) OR branch_id = $2::uuid)
          AND deleted_at IS NULL
        RETURNING ${POLICY_COLS}`,
      [libraryId, targetBranch, String(input.monthlyRentMinor), String(input.securityDepositMinor), String(input.lostKeyFeeMinor), String(input.lateFeePerDayMinor), input.currency],
    ),
  ) as LockerPolicySqlRow[];
  if (updated[0]) return mapLockerPolicyRow(updated[0]);

  const inserted = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_locker_policies
         (id, library_id, branch_id, monthly_rent_minor, security_deposit_minor, lost_key_fee_minor, late_fee_per_day_minor, currency, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::bigint, $5::bigint, $6::bigint, $7::bigint, $8, 0)
       RETURNING ${POLICY_COLS}`,
      [randomUUID(), libraryId, targetBranch, String(input.monthlyRentMinor), String(input.securityDepositMinor), String(input.lostKeyFeeMinor), String(input.lateFeePerDayMinor), input.currency],
    ),
  ) as LockerPolicySqlRow[];
  if (!inserted[0]) throw new AdminLockersMatrixTransactionFailedException();
  return mapLockerPolicyRow(inserted[0]);
}
