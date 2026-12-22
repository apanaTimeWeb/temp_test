// RESPONSIBILITY: Forward-only idempotent migration ensuring all 37 canonical public.admin_*_enum types exist and converting legacy varchar columns safely (BE Rule 24, 29, 95).
// FLOW: master-runtime-migrations.registry.ts -> AdminCoreEnsureCanonicalEnumTypes1796600000068 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

interface CanonicalAdminEnumSpec {
  readonly table: string;
  readonly column: string;
  readonly enumName: string;
  readonly values: readonly string[];
  readonly defaultValue: string | null;
}

const CANONICAL_ADMIN_ENUM_SPECS: readonly CanonicalAdminEnumSpec[] = [
  { table: 'admin_assets', column: 'amc_status', enumName: 'admin_assets_amc_status_enum', values: ['ACTIVE', 'ACTIVE_AMC', 'UNDER_WARRANTY', 'EXPIRED', 'EXPIRED_NO_AMC', 'NONE', 'NOT_APPLICABLE'], defaultValue: 'NONE' },
  { table: 'admin_assets', column: 'status', enumName: 'admin_assets_status_enum', values: ['ACTIVE', 'OPERATIONAL', 'UNDER_REPAIR', 'MAINTENANCE_REQUIRED', 'RETIRED', 'DISPOSED'], defaultValue: 'ACTIVE' },
  { table: 'admin_blacklist_entries', column: 'ban_duration', enumName: 'admin_blacklist_entries_ban_duration_enum', values: ['PERMANENT', 'TEMPORARY_30_DAYS', 'TEMPORARY_90_DAYS', 'TEMPORARY_180_DAYS', 'TEMPORARY_1_YEAR'], defaultValue: 'PERMANENT' },
  { table: 'admin_blacklist_entries', column: 'ban_scope', enumName: 'admin_blacklist_entries_ban_scope_enum', values: ['NETWORK_WIDE', 'BRANCH_SPECIFIC'], defaultValue: 'BRANCH_SPECIFIC' },
  { table: 'admin_blacklist_entries', column: 'category', enumName: 'admin_blacklist_entries_category_enum', values: ['THEFT_STOLEN_PROPERTY', 'INDISCIPLINE_MISCONDUCT', 'PHYSICAL_ALTERCATION', 'PROPERTY_VANDALISM', 'UNAUTHORIZED_OCCUPANCY', 'FEE_DEFAULT_FRAUD', 'OTHER'], defaultValue: 'OTHER' },
  { table: 'admin_blacklist_entries', column: 'status', enumName: 'admin_blacklist_entries_status_enum', values: ['BLACKLISTED', 'REVOKED', 'EXPIRED'], defaultValue: 'BLACKLISTED' },
  { table: 'admin_branch_settings', column: 'status', enumName: 'admin_branch_settings_status_enum', values: ['ACTIVE', 'INACTIVE'], defaultValue: 'ACTIVE' },
  { table: 'admin_complaints', column: 'priority', enumName: 'admin_complaints_priority_enum', values: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], defaultValue: 'MEDIUM' },
  { table: 'admin_complaints', column: 'status', enumName: 'admin_complaints_status_enum', values: ['OPEN', 'IN_PROGRESS', 'RESOLVED'], defaultValue: 'OPEN' },
  { table: 'admin_coupons', column: 'discount_type', enumName: 'admin_coupons_discount_type_enum', values: ['FLAT', 'PERCENT'], defaultValue: null },
  { table: 'admin_coupons', column: 'status', enumName: 'admin_coupons_status_enum', values: ['ACTIVE', 'EXPIRED', 'DISABLED'], defaultValue: 'ACTIVE' },
  { table: 'admin_daily_settlements', column: 'resolution_action', enumName: 'admin_daily_settlements_resolution_action_enum', values: ['DEDUCT_SALARY', 'CARRY_FORWARD', 'IMMEDIATE_DEPOSIT', 'WRITE_OFF'], defaultValue: null },
  { table: 'admin_daily_settlements', column: 'status', enumName: 'admin_daily_settlements_status_enum', values: ['PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED'], defaultValue: 'PENDING_APPROVAL' },
  { table: 'admin_expenses', column: 'mode', enumName: 'admin_expenses_mode_enum', values: ['CASH', 'UPI', 'CARD', 'BANK'], defaultValue: null },
  { table: 'admin_expenses', column: 'status', enumName: 'admin_expenses_status_enum', values: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'], defaultValue: 'APPROVED' },
  { table: 'admin_lockers', column: 'status', enumName: 'admin_lockers_status_enum', values: ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'], defaultValue: 'FREE' },
  { table: 'admin_members', column: 'fee_status', enumName: 'admin_members_fee_status_enum', values: ['PAID', 'DUE'], defaultValue: 'PAID' },
  { table: 'admin_members', column: 'status', enumName: 'admin_members_status_enum', values: ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'], defaultValue: 'ACTIVE' },
  { table: 'admin_membership_plans', column: 'status', enumName: 'admin_membership_plans_status_enum', values: ['ACTIVE', 'INACTIVE'], defaultValue: 'ACTIVE' },
  { table: 'admin_notices', column: 'priority', enumName: 'admin_notices_priority_enum', values: ['STANDARD', 'URGENT', 'EMERGENCY'], defaultValue: 'STANDARD' },
  { table: 'admin_notifications', column: 'priority', enumName: 'admin_notifications_priority_enum', values: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], defaultValue: 'MEDIUM' },
  { table: 'admin_payments', column: 'mode', enumName: 'admin_payments_mode_enum', values: ['CASH', 'UPI', 'CARD', 'BANK'], defaultValue: null },
  { table: 'admin_payments', column: 'status', enumName: 'admin_payments_status_enum', values: ['PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED'], defaultValue: 'PAID' },
  { table: 'admin_referral_payout_vouchers', column: 'mode', enumName: 'admin_referral_payout_vouchers_mode_enum', values: ['FEE_ADJUSTMENT', 'CASH_UPI'], defaultValue: null },
  { table: 'admin_refunds', column: 'status', enumName: 'admin_refunds_status_enum', values: ['PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'], defaultValue: 'REQUESTED' },
  { table: 'admin_seats', column: 'status', enumName: 'admin_seats_status_enum', values: ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'], defaultValue: 'FREE' },
  { table: 'admin_security_deposits', column: 'status', enumName: 'admin_security_deposits_status_enum', values: ['HELD', 'REFUNDED', 'FORFEITED'], defaultValue: 'HELD' },
  { table: 'admin_security_fraud_alerts', column: 'severity', enumName: 'admin_security_fraud_alerts_severity_enum', values: ['LOW_RISK', 'MEDIUM_RISK', 'HIGH_RISK'], defaultValue: 'HIGH_RISK' },
  { table: 'admin_staff', column: 'status', enumName: 'admin_staff_status_enum', values: ['ACTIVE', 'SUSPENDED', 'DEACTIVATED'], defaultValue: 'ACTIVE' },
  { table: 'admin_staff_attendance', column: 'status', enumName: 'admin_staff_attendance_status_enum', values: ['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'], defaultValue: null },
  { table: 'admin_staff_leave_requests', column: 'leave_type', enumName: 'admin_staff_leave_requests_leave_type_enum', values: ['CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID'], defaultValue: 'CASUAL' },
  { table: 'admin_staff_leave_requests', column: 'status', enumName: 'admin_staff_leave_requests_status_enum', values: ['PENDING', 'APPROVED', 'REJECTED'], defaultValue: 'PENDING' },
  { table: 'admin_staff_payrolls', column: 'status', enumName: 'admin_staff_payrolls_status_enum', values: ['PENDING', 'DISBURSED', 'ON_HOLD'], defaultValue: 'PENDING' },
  { table: 'admin_support_tickets', column: 'priority', enumName: 'admin_support_tickets_priority_enum', values: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], defaultValue: 'MEDIUM' },
  { table: 'admin_support_tickets', column: 'status', enumName: 'admin_support_tickets_status_enum', values: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'], defaultValue: 'OPEN' },
  { table: 'admin_whatsapp_logs', column: 'status', enumName: 'admin_whatsapp_logs_status_enum', values: ['QUEUED', 'SENT', 'DELIVERED', 'FAILED'], defaultValue: 'QUEUED' },
  { table: 'admin_whatsapp_templates', column: 'dispatch_mode', enumName: 'admin_whatsapp_templates_dispatch_mode_enum', values: ['AUTO_API_SINGLE', 'MANUAL_FREE_WEB'], defaultValue: 'AUTO_API_SINGLE' },
];

function escapeLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

export class AdminCoreEnsureCanonicalEnumTypes1796600000068 implements MigrationInterface {
  name = 'AdminCoreEnsureCanonicalEnumTypes1796600000068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const spec of CANONICAL_ADMIN_ENUM_SPECS) {
      const valuesSql = spec.values.map((v) => `'${escapeLiteral(v)}'`).join(', ');
      const setDefaultSql = spec.defaultValue
        ? `ALTER TABLE public."${spec.table}" ALTER COLUMN "${spec.column}" SET DEFAULT '${escapeLiteral(spec.defaultValue)}'::public."${spec.enumName}";`
        : '';
      const addMissingValuesSql = spec.values
        .map(
          (v) =>
            `IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = '${spec.enumName}' AND e.enumlabel = '${escapeLiteral(v)}') THEN ALTER TYPE public."${spec.enumName}" ADD VALUE '${escapeLiteral(v)}'; END IF;`,
        )
        .join('\n          ');

      await queryRunner.query(`
        DO $enum_mig$
        DECLARE
          v_col_type text;
          v_attnum smallint;
          v_con record;
          v_idx record;
          v_saved_indexes text[] := ARRAY[]::text[];
          v_idx_sql text;
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = '${spec.enumName}'
          ) THEN
            CREATE TYPE public."${spec.enumName}" AS ENUM (${valuesSql});
          ELSE
            ${addMissingValuesSql}
          END IF;

          SELECT c.data_type INTO v_col_type
            FROM information_schema.columns c
           WHERE c.table_schema = 'public'
             AND c.table_name = '${spec.table}'
             AND c.column_name = '${spec.column}';

          IF v_col_type IS NOT NULL AND v_col_type <> 'USER-DEFINED' THEN
            SELECT a.attnum INTO v_attnum
              FROM pg_attribute a
              JOIN pg_class r ON r.oid = a.attrelid
              JOIN pg_namespace n ON n.oid = r.relnamespace
             WHERE n.nspname = 'public'
               AND r.relname = '${spec.table}'
               AND a.attname = '${spec.column}'
               AND NOT a.attisdropped;

            FOR v_con IN
              SELECT con.conname
                FROM pg_constraint con
                JOIN pg_class r ON r.oid = con.conrelid
                JOIN pg_namespace n ON n.oid = r.relnamespace
               WHERE n.nspname = 'public'
                 AND r.relname = '${spec.table}'
                 AND con.contype = 'c'
                 AND v_attnum = ANY (con.conkey)
            LOOP
              EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', '${spec.table}', v_con.conname);
            END LOOP;

            FOR v_idx IN
              SELECT i.relname AS index_name, pg_get_indexdef(ix.indexrelid) AS index_def
                FROM pg_index ix
                JOIN pg_class t ON t.oid = ix.indrelid
                JOIN pg_class i ON i.oid = ix.indexrelid
                JOIN pg_namespace n ON n.oid = t.relnamespace
               WHERE n.nspname = 'public'
                 AND t.relname = '${spec.table}'
                 AND ix.indpred IS NOT NULL
                 AND pg_get_expr(ix.indpred, ix.indrelid) ~ ('\\m' || '${spec.column}' || '\\M')
            LOOP
              v_saved_indexes := array_append(v_saved_indexes, regexp_replace(v_idx.index_def, '::(character varying|text)(\\[\\])?', '', 'g'));
              EXECUTE format('DROP INDEX IF EXISTS public.%I', v_idx.index_name);
            END LOOP;

            ALTER TABLE public."${spec.table}" ALTER COLUMN "${spec.column}" DROP DEFAULT;
            ALTER TABLE public."${spec.table}" ALTER COLUMN "${spec.column}" TYPE public."${spec.enumName}" USING "${spec.column}"::text::public."${spec.enumName}";
            ${setDefaultSql}

            FOREACH v_idx_sql IN ARRAY v_saved_indexes LOOP
              EXECUTE v_idx_sql;
            END LOOP;
          END IF;
        END $enum_mig$;
      `);
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Forward-only: PostgreSQL enum types referenced by live columns and repositories cannot be safely dropped in down().
  }
}
