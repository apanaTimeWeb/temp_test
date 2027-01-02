// RESPONSIBILITY: Real transactional PostgreSQL insert/overwrite engine for Reading Room imports.
// FLOW: SuperadminImportMigrationStoreRepository -> commit.helper.ts -> admin_members | admin_seats | admin_lockers | admin_payments

import { randomUUID } from 'node:crypto';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import { SuperadminImportMigrationValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import type { CommitExecutionMeta, OverwrittenRowSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';
import { str } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-domain/superadmin-import-migration-row-validator.domain.js';
import { lookupExistingImportKeysAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-rollback.helper.js';

export { lookupExistingImportKeysAsync };

type QueryFn = (sql: string, params?: unknown[]) => Promise<unknown>;

function parseMajorToMinorExact(raw: string, fieldName: string): number {
  const cleaned = raw.trim().replace(/,/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) {
    throw new SuperadminImportMigrationValidationException(
      'IMPORT.MIGRATION.INVALID_AMOUNT',
      `Invalid non-negative monetary amount for ${fieldName}: "${raw}".`,
    );
  }
  const whole = BigInt(match[1]);
  const frac = (match[2] ?? '').padEnd(2, '0');
  const total = whole * 100n + BigInt(frac);
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new SuperadminImportMigrationValidationException(
      'IMPORT.MIGRATION.INVALID_AMOUNT',
      `Monetary amount for ${fieldName} exceeds safe integer bounds.`,
    );
  }
  return Number(total);
}

function parseMinorExact(raw: string, fieldName: string): number {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) {
    throw new SuperadminImportMigrationValidationException(
      'IMPORT.MIGRATION.INVALID_AMOUNT',
      `Invalid non-negative integer minor amount for ${fieldName}: "${raw}".`,
    );
  }
  const total = BigInt(cleaned);
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new SuperadminImportMigrationValidationException(
      'IMPORT.MIGRATION.INVALID_AMOUNT',
      `Minor amount for ${fieldName} exceeds safe integer bounds.`,
    );
  }
  return Number(total);
}

function toMinorUnits(row: Record<string, unknown>, minorKey: string, majorKey: string): number {
  const minorRaw = row[minorKey];
  if (minorRaw !== undefined && minorRaw !== null && str(minorRaw) !== '') {
    return parseMinorExact(str(minorRaw), minorKey);
  }
  const majorRaw = row[majorKey];
  if (majorRaw !== undefined && majorRaw !== null && str(majorRaw) !== '') {
    return parseMajorToMinorExact(str(majorRaw), majorKey);
  }
  return 0;
}

function getRowIdentityKey(entityType: string, row: Record<string, unknown>): string {
  if (entityType === 'MEMBERS') return str(row.email ?? row.Email).toLowerCase();
  if (entityType === 'SEATS') return str(row.seat_code ?? row.seatCode ?? row.code).toLowerCase();
  if (entityType === 'LOCKERS') return str(row.locker_code ?? row.lockerCode ?? row.code).toLowerCase();
  return '';
}

export async function executeImportCommitAsync(
  query: QueryFn,
  input: {
    readonly entityType: string;
    readonly libraryId: string;
    readonly branchId: string;
    readonly duplicateStrategy: string;
    readonly rows: readonly Record<string, unknown>[];
    readonly quotaPolicy?: CoreQuotaPolicyService;
  },
): Promise<CommitExecutionMeta> {
  const insertedIds: string[] = [];
  const overwrittenRows: OverwrittenRowSnapshot[] = [];
  let insertedCount = 0; let overwrittenCount = 0; let skippedCount = 0;
  const overwrite = input.duplicateStrategy === 'OVERWRITE';
  const needsKeyLookup = input.entityType === 'PAYMENTS' || (Boolean(input.quotaPolicy) && (input.entityType === 'MEMBERS' || input.entityType === 'SEATS' || input.entityType === 'LOCKERS'));
  const { dbKeys, memberRefMap } = needsKeyLookup
    ? await lookupExistingImportKeysAsync(query, input.entityType, input.libraryId, input.branchId)
    : { dbKeys: new Set<string>(), memberRefMap: new Map<string, string>() };

  // INF-07: Enforce tenant SaaS quota before inserting new MEMBERS, SEATS, or LOCKERS rows.
  if (input.quotaPolicy && (input.entityType === 'MEMBERS' || input.entityType === 'SEATS' || input.entityType === 'LOCKERS')) {
    const seenNewKeys = new Set<string>();
    for (const row of input.rows) {
      const key = getRowIdentityKey(input.entityType, row);
      if (key && !dbKeys.has(key)) seenNewKeys.add(key);
    }
    if (seenNewKeys.size > 0) {
      await input.quotaPolicy.assertCanCreate({
        executor: { query },
        libraryId: input.libraryId,
        resource: input.entityType,
        delta: seenNewKeys.size,
        enforceBlock: true,
      });
    }
  }

  for (const row of input.rows) {
    if (input.entityType === 'MEMBERS') {
      const email = str(row.email ?? row.Email).toLowerCase();
      const existing = (await query(`SELECT id::text AS id, name, phone, member_code, status::text, fee_status::text, join_date::text, expiry_date::text, total_paid_minor, due_fee_minor FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $3::uuid AND LOWER(email) = $2 AND deleted_at IS NULL LIMIT 1`, [input.libraryId, email, input.branchId])) as Array<Record<string, unknown>>;
      const params = [str(row.name ?? row.full_name), str(row.phone ?? row.phone_number), str(row.member_code ?? row.memberCode) || null, (str(row.status) || 'ACTIVE').toUpperCase(), (str(row.fee_status ?? row.feeStatus) || 'PAID').toUpperCase(), str(row.join_date ?? row.joinDate), str(row.expiry_date ?? row.expiryDate), toMinorUnits(row, 'total_paid_minor', 'total_paid'), toMinorUnits(row, 'due_fee_minor', 'due_fee')];
      if (existing[0]) {
        if (!overwrite) { skippedCount += 1; continue; }
        const id = String(existing[0].id);
        overwrittenRows.push({ table: 'admin_members', id, previous: existing[0] });
        await query(`UPDATE public.admin_members SET name = $2, phone = $3, member_code = $4, status = $5::admin_members_status_enum, fee_status = $6::admin_members_fee_status_enum, join_date = $7::date, expiry_date = $8::date, total_paid_minor = $9::bigint, due_fee_minor = $10::bigint, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $11::uuid AND branch_id = $12::uuid AND deleted_at IS NULL`, [id, ...params, input.libraryId, input.branchId]);
        overwrittenCount += 1;
      } else {
        const id = randomUUID();
        await query(`INSERT INTO public.admin_members (id, library_id, branch_id, email, name, phone, member_code, status, fee_status, join_date, expiry_date, total_paid_minor, due_fee_minor, currency, address, gender, category, department, created_at, updated_at) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::admin_members_status_enum, $9::admin_members_fee_status_enum, $10::date, $11::date, $12::bigint, $13::bigint, $14, $15, $16, $17, $18, NOW(), NOW())`, [id, input.libraryId, input.branchId, email, ...params, (str(row.currency) || 'INR').toUpperCase(), str(row.address) || null, str(row.gender) || null, str(row.category) || null, str(row.department) || null]);
        insertedIds.push(id); insertedCount += 1;
      }
    } else if (input.entityType === 'SEATS') {
      const code = str(row.seat_code ?? row.seatCode ?? row.code);
      const status = (str(row.status) || 'FREE').toUpperCase();
      const zone = str(row.zone_label ?? row.zoneLabel) || null;
      const note = str(row.maintenance_note ?? row.maintenanceNote) || null;
      const existing = (await query(`SELECT id::text AS id, zone_label, status::text, maintenance_note FROM public.admin_seats WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(seat_code) = LOWER($3) AND deleted_at IS NULL LIMIT 1`, [input.libraryId, input.branchId, code])) as Array<Record<string, unknown>>;
      if (existing[0]) {
        if (!overwrite) { skippedCount += 1; continue; }
        const id = String(existing[0].id);
        overwrittenRows.push({ table: 'admin_seats', id, previous: existing[0] });
        await query(`UPDATE public.admin_seats SET zone_label = $2, status = $3::admin_seats_status_enum, maintenance_note = $4, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $5::uuid AND branch_id = $6::uuid AND deleted_at IS NULL`, [id, zone, status, note, input.libraryId, input.branchId]);
        overwrittenCount += 1;
      } else {
        const id = randomUUID();
        await query(`INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, maintenance_note, created_at, updated_at) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::admin_seats_status_enum, $7, NOW(), NOW())`, [id, input.libraryId, input.branchId, code, zone, status, note]);
        insertedIds.push(id); insertedCount += 1;
      }
    } else if (input.entityType === 'LOCKERS') {
      const code = str(row.locker_code ?? row.lockerCode ?? row.code);
      const status = (str(row.status) || 'FREE').toUpperCase();
      const keyNo = str(row.key_number ?? row.keyNumber) || null;
      const seatNo = str(row.seat_number ?? row.seatNumber) || null;
      const existing = (await query(`SELECT id::text AS id, key_number, seat_number, status::text, deleted_at FROM public.admin_lockers WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(locker_code) = LOWER($3) AND deleted_at IS NULL LIMIT 1`, [input.libraryId, input.branchId, code])) as Array<Record<string, unknown>>;
      if (existing[0]) {
        if (!overwrite) { skippedCount += 1; continue; }
        const id = String(existing[0].id);
        overwrittenRows.push({ table: 'admin_lockers', id, previous: existing[0] });
        await query(`UPDATE public.admin_lockers SET key_number = $2, seat_number = $3, status = $4::admin_lockers_status_enum, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $5::uuid AND branch_id = $6::uuid AND deleted_at IS NULL`, [id, keyNo, seatNo, status, input.libraryId, input.branchId]);
        overwrittenCount += 1;
      } else {
        const id = randomUUID();
        await query(`INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, key_number, seat_number, status, created_at, updated_at) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::admin_lockers_status_enum, NOW(), NOW())`, [id, input.libraryId, input.branchId, code, keyNo, seatNo, status]);
        insertedIds.push(id); insertedCount += 1;
      }
    } else if (input.entityType === 'PAYMENTS') {
      const receipt = str(row.receipt_number ?? row.receiptNumber);
      const memberRef = str(row.member_id ?? row.memberId ?? row.member_email ?? row.email ?? row.member_code ?? row.memberCode).toLowerCase();
      const memberId = memberRefMap.get(memberRef);
      if (!memberId) { skippedCount += 1; continue; }
      const existing = (await query(`SELECT id::text AS id, payment_date::text, amount_minor, late_fee_minor, mode::text, status::text, remark, deleted_at FROM public.admin_payments WHERE library_id = $1::uuid AND branch_id = $3::uuid AND LOWER(receipt_number) = LOWER($2) AND deleted_at IS NULL LIMIT 1`, [input.libraryId, receipt, input.branchId])) as Array<Record<string, unknown>>;
      const payDate = str(row.payment_date ?? row.paymentDate);
      const amountMinor = toMinorUnits(row, 'amount_minor', 'amount');
      const lateFeeMinor = toMinorUnits(row, 'late_fee_minor', 'late_fee');
      const mode = (str(row.mode) || 'CASH').toUpperCase();
      const status = (str(row.status) || 'PAID').toUpperCase();
      const remark = str(row.remark) || null;
      if (existing[0]) {
        if (!overwrite) { skippedCount += 1; continue; }
        const id = String(existing[0].id);
        overwrittenRows.push({ table: 'admin_payments', id, previous: existing[0] });
        await query(`UPDATE public.admin_payments SET payment_date = $2::date, amount_minor = $3::bigint, late_fee_minor = $4::bigint, mode = $5::admin_payments_mode_enum, status = $6::admin_payments_status_enum, remark = $7, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $8::uuid AND branch_id = $9::uuid AND deleted_at IS NULL`, [id, payDate, amountMinor, lateFeeMinor, mode, status, remark, input.libraryId, input.branchId]);
        overwrittenCount += 1;
      } else {
        const id = randomUUID();
        await query(`INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark, created_at, updated_at) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, $8::bigint, $9, $10::admin_payments_mode_enum, $11, $12, $13::admin_payments_status_enum, $14, NOW(), NOW())`, [id, input.libraryId, input.branchId, receipt, memberId, payDate, amountMinor, lateFeeMinor, (str(row.currency) || 'INR').toUpperCase(), mode, str(row.txn_id ?? row.txnId) || null, str(row.received_by ?? row.receivedBy) || null, status, remark]);
        insertedIds.push(id); insertedCount += 1;
      }
    }
  }
  return { insertedIds, overwrittenRows, insertedCount, overwrittenCount, skippedCount };
}
