// RESPONSIBILITY: Schema evolution migrating Batch 2 Superadmin tables (billing invoices, failure policies, subscriptions overview/history, usage overview, quota requests) from payload JSONB blobs to typed relational PostgreSQL columns.
// FLOW: TypeORM MigrationRunner -> PostgreSQL superadmin_billing_*, superadmin_subscriptions_*, superadmin_usage_* tables.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBillingSubscriptionsUsageConvertToRelational1796600000011
  implements MigrationInterface
{
  name = 'SuperadminBillingSubscriptionsUsageConvertToRelational1796600000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. superadmin_billing_invoices_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS tenant text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS legal_name text NULL,
        ADD COLUMN IF NOT EXISTS billing_address text NULL,
        ADD COLUMN IF NOT EXISTS city_state_pin text NULL,
        ADD COLUMN IF NOT EXISTS invoice_date text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS due_date text NULL,
        ADD COLUMN IF NOT EXISTS amount numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS subtotal numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS discount numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS cgst numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS sgst numeric(14,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS igst numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS tax_type text NOT NULL DEFAULT 'intra',
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Pending',
        ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT 'UPI',
        ADD COLUMN IF NOT EXISTS gateway text NULL,
        ADD COLUMN IF NOT EXISTS gst text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS phone text NULL,
        ADD COLUMN IF NOT EXISTS email text NULL,
        ADD COLUMN IF NOT EXISTS contact text NULL,
        ADD COLUMN IF NOT EXISTS plan_name text NULL,
        ADD COLUMN IF NOT EXISTS billing_cycle text NOT NULL DEFAULT 'Monthly',
        ADD COLUMN IF NOT EXISTS paid_amount numeric(14,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS balance_due numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS retry_count integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS failure_reason text NULL,
        ADD COLUMN IF NOT EXISTS webhook_verified boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS credit_note_id text NULL,
        ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS late_fee_applied numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS utr text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_billing_invoices_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_billing_invoices_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            tenant = COALESCE(NULLIF(payload->>'tenant', ''), tenant),
            legal_name = COALESCE(NULLIF(payload->>'legalName', ''), legal_name),
            billing_address = COALESCE(NULLIF(payload->>'billingAddress', ''), billing_address),
            city_state_pin = COALESCE(NULLIF(payload->>'cityStatePin', ''), city_state_pin),
            invoice_date = COALESCE(NULLIF(payload->>'date', ''), NULLIF(payload->>'invoiceDate', ''), invoice_date),
            due_date = COALESCE(NULLIF(payload->>'dueDate', ''), due_date),
            amount = COALESCE(NULLIF(payload->>'amount', '')::numeric, amount),
            subtotal = COALESCE(NULLIF(payload->>'subtotal', '')::numeric, subtotal),
            discount = COALESCE(NULLIF(payload->>'discount', '')::numeric, discount),
            cgst = COALESCE(NULLIF(payload->>'cgst', '')::numeric, cgst),
            sgst = COALESCE(NULLIF(payload->>'sgst', '')::numeric, sgst),
            igst = COALESCE(NULLIF(payload->>'igst', '')::numeric, igst),
            tax_type = COALESCE(NULLIF(payload->>'taxType', ''), tax_type),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            method = COALESCE(NULLIF(payload->>'method', ''), method),
            gateway = COALESCE(NULLIF(payload->>'gateway', ''), gateway),
            gst = COALESCE(NULLIF(payload->>'gst', ''), gst),
            phone = COALESCE(NULLIF(payload->>'phone', ''), phone),
            email = COALESCE(NULLIF(payload->>'email', ''), email),
            contact = COALESCE(NULLIF(payload->>'contact', ''), contact),
            plan_name = COALESCE(NULLIF(payload->>'planName', ''), plan_name),
            billing_cycle = COALESCE(NULLIF(payload->>'billingCycle', ''), billing_cycle),
            paid_amount = COALESCE(NULLIF(payload->>'paidAmount', '')::numeric, paid_amount),
            balance_due = COALESCE(NULLIF(payload->>'balanceDue', '')::numeric, balance_due),
            retry_count = COALESCE(NULLIF(payload->>'retryCount', '')::integer, retry_count),
            failure_reason = COALESCE(NULLIF(payload->>'failureReason', ''), failure_reason),
            webhook_verified = COALESCE((payload->>'webhookVerified')::boolean, webhook_verified),
            credit_note_id = COALESCE(NULLIF(payload->>'creditNoteId', ''), credit_note_id),
            items = CASE WHEN jsonb_typeof(payload->'items') = 'array' THEN payload->'items' ELSE items END,
            revision = COALESCE(NULLIF(payload->>'revision', '')::integer, revision),
            late_fee_applied = COALESCE(NULLIF(payload->>'lateFeeApplied', '')::numeric, late_fee_applied),
            utr = COALESCE(NULLIF(payload->>'utr', ''), utr)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_billing_invoices_status_cycle
      ON public.superadmin_billing_invoices_records (status, billing_cycle)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_billing_invoices_library_id
      ON public.superadmin_billing_invoices_records (library_id)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        DROP COLUMN IF EXISTS payload
    `);

    // 2. superadmin_billing_failure_policies
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_failure_policies
        ADD COLUMN IF NOT EXISTS max_retries integer NOT NULL DEFAULT 3,
        ADD COLUMN IF NOT EXISTS retry_interval_hours integer NOT NULL DEFAULT 24,
        ADD COLUMN IF NOT EXISTS grace_days_before_suspension integer NOT NULL DEFAULT 7,
        ADD COLUMN IF NOT EXISTS auto_suspend_on_final_failure boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS notify_whatsapp_on_failure boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS notify_email_on_failure boolean NOT NULL DEFAULT true
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_billing_failure_policies' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_billing_failure_policies
          SET
            max_retries = COALESCE(NULLIF(payload->>'maxRetries', '')::integer, max_retries),
            retry_interval_hours = COALESCE(NULLIF(payload->>'retryIntervalHours', '')::integer, retry_interval_hours),
            grace_days_before_suspension = COALESCE(NULLIF(payload->>'graceDaysBeforeSuspension', '')::integer, grace_days_before_suspension),
            auto_suspend_on_final_failure = COALESCE((payload->>'autoSuspendOnFinalFailure')::boolean, auto_suspend_on_final_failure),
            notify_whatsapp_on_failure = COALESCE((payload->>'notifyWhatsappOnFailure')::boolean, notify_whatsapp_on_failure),
            notify_email_on_failure = COALESCE((payload->>'notifyEmailOnFailure')::boolean, notify_email_on_failure)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_failure_policies
        DROP COLUMN IF EXISTS payload
    `);

    // 3. superadmin_subscriptions_overview_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS plan_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS library_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS plan_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'TRIAL',
        ADD COLUMN IF NOT EXISTS display_status text NOT NULL DEFAULT 'Trial'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        ADD COLUMN IF NOT EXISTS billing_cycle text NOT NULL DEFAULT 'MONTHLY',
        ADD COLUMN IF NOT EXISTS display_cycle text NOT NULL DEFAULT 'Monthly',
        ADD COLUMN IF NOT EXISTS mrr numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS recurring_amount_minor text NULL,
        ADD COLUMN IF NOT EXISTS currency varchar(8) NULL,
        ADD COLUMN IF NOT EXISTS starts_at timestamptz NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        ADD COLUMN IF NOT EXISTS expires_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS renewal_date text NULL,
        ADD COLUMN IF NOT EXISTS grace_period_days integer NULL,
        ADD COLUMN IF NOT EXISTS auto_renewal boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS discount_percent numeric(6,2) NULL,
        ADD COLUMN IF NOT EXISTS branches_count integer NOT NULL DEFAULT 1
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS email text NULL,
        ADD COLUMN IF NOT EXISTS phone text NULL,
        ADD COLUMN IF NOT EXISTS billing_contact text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_subscriptions_overview_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_subscriptions_overview_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            plan_id = COALESCE(NULLIF(payload->>'planId', ''), plan_id),
            library_name = COALESCE(NULLIF(payload->>'libraryName', ''), NULLIF(payload->>'tenant', ''), library_name),
            plan_name = COALESCE(NULLIF(payload->>'planName', ''), NULLIF(payload->>'plan', ''), plan_name),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            display_status = COALESCE(NULLIF(payload->>'displayStatus', ''), display_status),
            billing_cycle = COALESCE(NULLIF(payload->>'billingCycle', ''), NULLIF(payload->>'cycle', ''), billing_cycle),
            display_cycle = COALESCE(NULLIF(payload->>'displayCycle', ''), display_cycle),
            mrr = COALESCE(NULLIF(payload->>'mrr', '')::numeric, NULLIF(payload->>'monthlyAmount', '')::numeric, mrr),
            recurring_amount_minor = COALESCE(NULLIF(payload->>'recurringAmountMinor', ''), recurring_amount_minor),
            currency = COALESCE(NULLIF(payload->>'currency', ''), currency),
            starts_at = COALESCE(NULLIF(payload->>'startsAt', '')::timestamptz, starts_at),
            expires_at = COALESCE(NULLIF(payload->>'expiresAt', '')::timestamptz, expires_at),
            renewal_date = COALESCE(NULLIF(payload->>'renewalDate', ''), renewal_date),
            grace_period_days = COALESCE(NULLIF(payload->>'gracePeriodDays', '')::integer, grace_period_days),
            auto_renewal = COALESCE((payload->>'autoRenewal')::boolean, auto_renewal),
            discount_percent = COALESCE(NULLIF(payload->>'discountPercent', '')::numeric, discount_percent),
            branches_count = COALESCE(NULLIF(payload->>'branchesCount', '')::integer, branches_count),
            revision = COALESCE(NULLIF(payload->>'revision', '')::integer, revision),
            email = COALESCE(NULLIF(payload->>'email', ''), email),
            phone = COALESCE(NULLIF(payload->>'phone', ''), phone),
            billing_contact = COALESCE(NULLIF(payload->>'billingContact', ''), billing_contact)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_sub_overview_library_status
      ON public.superadmin_subscriptions_overview_records (library_id, status)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        DROP COLUMN IF EXISTS payload
    `);

    // 4. superadmin_subscriptions_overview_history
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_history
        ADD COLUMN IF NOT EXISTS actor_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS operation text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS previous_status text NULL,
        ADD COLUMN IF NOT EXISTS next_status text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS reason text NULL,
        ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_subscriptions_overview_history' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_subscriptions_overview_history
          SET
            actor_id = COALESCE(NULLIF(payload->>'actorId', ''), actor_id),
            operation = COALESCE(NULLIF(payload->>'operation', ''), operation),
            previous_status = COALESCE(NULLIF(payload->>'previousStatus', ''), previous_status),
            next_status = COALESCE(NULLIF(payload->>'nextStatus', ''), next_status),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            revision = COALESCE(NULLIF(payload->>'revision', '')::integer, revision)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_history
        DROP COLUMN IF EXISTS payload
    `);

    // 5. superadmin_usage_overview_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        ADD COLUMN IF NOT EXISTS name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS plan_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS plan_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS overage_policy text NOT NULL DEFAULT 'HARD_STOP',
        ADD COLUMN IF NOT EXISTS has_pending_request boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS pending_request_note text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        ADD COLUMN IF NOT EXISTS branch_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS admin_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS staff_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS member_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS storage_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS sms_usage jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        ADD COLUMN IF NOT EXISTS whatsapp_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS email_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS api_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS export_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS backup_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS file_upload_usage jsonb NOT NULL DEFAULT '{}'::jsonb
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_usage_overview_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_usage_overview_records
          SET
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            plan_name = COALESCE(NULLIF(payload->>'planName', ''), plan_name),
            plan_id = COALESCE(NULLIF(payload->>'planId', ''), plan_id),
            overage_policy = COALESCE(NULLIF(payload->>'overagePolicy', ''), overage_policy),
            has_pending_request = COALESCE((payload->>'hasPendingRequest')::boolean, has_pending_request),
            pending_request_note = COALESCE(NULLIF(payload->>'pendingRequestNote', ''), pending_request_note),
            branch_usage = COALESCE(payload->'branchUsage', branch_usage),
            admin_usage = COALESCE(payload->'adminUsage', admin_usage),
            staff_usage = COALESCE(payload->'staffUsage', staff_usage),
            member_usage = COALESCE(payload->'memberUsage', member_usage),
            storage_usage = COALESCE(payload->'storageUsage', storage_usage),
            sms_usage = COALESCE(payload->'smsUsage', sms_usage),
            whatsapp_usage = COALESCE(payload->'whatsappUsage', whatsapp_usage),
            email_usage = COALESCE(payload->'emailUsage', email_usage),
            api_usage = COALESCE(payload->'apiUsage', api_usage),
            export_usage = COALESCE(payload->'exportUsage', export_usage),
            backup_usage = COALESCE(payload->'backupUsage', backup_usage),
            file_upload_usage = COALESCE(payload->'fileUploadUsage', file_upload_usage)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_usage_overview_policy_pending
      ON public.superadmin_usage_overview_records (overage_policy, has_pending_request)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        DROP COLUMN IF EXISTS payload
    `);

    // 6. superadmin_usage_quota_requests_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS library_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS plan_name text NULL,
        ADD COLUMN IF NOT EXISTS resource_type text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS current_usage numeric NULL,
        ADD COLUMN IF NOT EXISTS current_limit integer NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        ADD COLUMN IF NOT EXISTS requested_limit integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS unit text NULL,
        ADD COLUMN IF NOT EXISTS business_justification text NULL,
        ADD COLUMN IF NOT EXISTS submitted_by_name text NULL,
        ADD COLUMN IF NOT EXISTS submitted_by_email text NULL,
        ADD COLUMN IF NOT EXISTS submitted_by_role text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        ADD COLUMN IF NOT EXISTS submitted_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS approved_limit integer NULL,
        ADD COLUMN IF NOT EXISTS addon_fee_monthly_inr numeric(12,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'PENDING',
        ADD COLUMN IF NOT EXISTS review_notes text NULL,
        ADD COLUMN IF NOT EXISTS rejection_reason text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        ADD COLUMN IF NOT EXISTS requested_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS reviewed_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS reviewed_by text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_usage_quota_requests_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_usage_quota_requests_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            library_name = COALESCE(NULLIF(payload->>'libraryName', ''), library_name),
            plan_name = COALESCE(NULLIF(payload->>'planName', ''), plan_name),
            resource_type = COALESCE(NULLIF(payload->>'resourceType', ''), resource_type),
            current_usage = COALESCE(NULLIF(payload->>'currentUsage', '')::numeric, current_usage),
            current_limit = COALESCE(NULLIF(payload->>'currentLimit', '')::integer, current_limit),
            requested_limit = COALESCE(NULLIF(payload->>'requestedLimit', '')::integer, requested_limit),
            unit = COALESCE(NULLIF(payload->>'unit', ''), unit),
            business_justification = COALESCE(NULLIF(payload->>'businessJustification', ''), business_justification),
            submitted_by_name = COALESCE(NULLIF(payload->'submittedBy'->>'name', ''), submitted_by_name),
            submitted_by_email = COALESCE(NULLIF(payload->'submittedBy'->>'email', ''), submitted_by_email),
            submitted_by_role = COALESCE(NULLIF(payload->'submittedBy'->>'role', ''), submitted_by_role),
            submitted_at = COALESCE(NULLIF(payload->>'submittedAt', '')::timestamptz, submitted_at),
            approved_limit = COALESCE(NULLIF(payload->>'approvedLimit', '')::integer, approved_limit),
            addon_fee_monthly_inr = COALESCE(NULLIF(payload->>'addonFeeMonthlyInr', '')::numeric, addon_fee_monthly_inr),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            review_notes = COALESCE(NULLIF(payload->>'reviewNotes', ''), review_notes),
            rejection_reason = COALESCE(NULLIF(payload->>'rejectionReason', ''), rejection_reason),
            requested_at = COALESCE(NULLIF(payload->>'requestedAt', '')::timestamptz, requested_at),
            reviewed_at = COALESCE(NULLIF(payload->>'reviewedAt', '')::timestamptz, reviewed_at),
            reviewed_by = COALESCE(NULLIF(payload->>'reviewedBy', ''), reviewed_by)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_usage_quota_requests_status_type
      ON public.superadmin_usage_quota_requests_records (status, resource_type)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_usage_quota_requests_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'libraryId', library_id, 'libraryName', library_name, 'planName', plan_name,
        'resourceType', resource_type, 'currentUsage', current_usage, 'currentLimit', current_limit,
        'requestedLimit', requested_limit, 'unit', unit, 'businessJustification', business_justification,
        'submittedBy', CASE WHEN submitted_by_name IS NOT NULL OR submitted_by_email IS NOT NULL THEN jsonb_strip_nulls(jsonb_build_object('name', submitted_by_name, 'email', submitted_by_email, 'role', submitted_by_role)) ELSE NULL END,
        'submittedAt', submitted_at, 'approvedLimit', approved_limit, 'addonFeeMonthlyInr', addon_fee_monthly_inr,
        'status', status, 'reviewNotes', review_notes, 'rejectionReason', rejection_reason,
        'requestedAt', requested_at, 'reviewedAt', reviewed_at, 'reviewedBy', reviewed_by
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_usage_quota_requests_status_type`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_quota_requests_records
        DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS reviewed_at, DROP COLUMN IF EXISTS requested_at,
        DROP COLUMN IF EXISTS rejection_reason, DROP COLUMN IF EXISTS review_notes, DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS addon_fee_monthly_inr, DROP COLUMN IF EXISTS approved_limit, DROP COLUMN IF EXISTS submitted_at,
        DROP COLUMN IF EXISTS submitted_by_role, DROP COLUMN IF EXISTS submitted_by_email, DROP COLUMN IF EXISTS submitted_by_name,
        DROP COLUMN IF EXISTS business_justification, DROP COLUMN IF EXISTS unit, DROP COLUMN IF EXISTS requested_limit,
        DROP COLUMN IF EXISTS current_limit, DROP COLUMN IF EXISTS current_usage, DROP COLUMN IF EXISTS resource_type,
        DROP COLUMN IF EXISTS plan_name, DROP COLUMN IF EXISTS library_name, DROP COLUMN IF EXISTS library_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_usage_overview_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'name', name, 'planName', plan_name, 'planId', plan_id,
        'overagePolicy', overage_policy, 'hasPendingRequest', has_pending_request, 'pendingRequestNote', pending_request_note,
        'branchUsage', branch_usage, 'adminUsage', admin_usage, 'staffUsage', staff_usage, 'memberUsage', member_usage,
        'storageUsage', storage_usage, 'smsUsage', sms_usage, 'whatsappUsage', whatsapp_usage, 'emailUsage', email_usage,
        'apiUsage', api_usage, 'exportUsage', export_usage, 'backupUsage', backup_usage, 'fileUploadUsage', file_upload_usage
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_usage_overview_policy_pending`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_usage_overview_records
        DROP COLUMN IF EXISTS file_upload_usage, DROP COLUMN IF EXISTS backup_usage, DROP COLUMN IF EXISTS export_usage,
        DROP COLUMN IF EXISTS api_usage, DROP COLUMN IF EXISTS email_usage, DROP COLUMN IF EXISTS whatsapp_usage,
        DROP COLUMN IF EXISTS sms_usage, DROP COLUMN IF EXISTS storage_usage, DROP COLUMN IF EXISTS member_usage,
        DROP COLUMN IF EXISTS staff_usage, DROP COLUMN IF EXISTS admin_usage, DROP COLUMN IF EXISTS branch_usage,
        DROP COLUMN IF EXISTS pending_request_note, DROP COLUMN IF EXISTS has_pending_request, DROP COLUMN IF EXISTS overage_policy,
        DROP COLUMN IF EXISTS plan_id, DROP COLUMN IF EXISTS plan_name, DROP COLUMN IF EXISTS name
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_history
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_subscriptions_overview_history
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'subscriptionId', subscription_id, 'occurredAt', occurred_at,
        'actorId', actor_id, 'operation', operation, 'previousStatus', previous_status,
        'nextStatus', next_status, 'reason', reason, 'revision', revision
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_history
        DROP COLUMN IF EXISTS revision, DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS next_status,
        DROP COLUMN IF EXISTS previous_status, DROP COLUMN IF EXISTS operation, DROP COLUMN IF EXISTS actor_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_subscriptions_overview_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'libraryId', library_id, 'planId', plan_id, 'libraryName', library_name, 'planName', plan_name,
        'status', status, 'displayStatus', display_status, 'billingCycle', billing_cycle, 'displayCycle', display_cycle,
        'mrr', mrr, 'recurringAmountMinor', recurring_amount_minor, 'currency', currency, 'startsAt', starts_at,
        'expiresAt', expires_at, 'renewalDate', renewal_date, 'gracePeriodDays', grace_period_days,
        'autoRenewal', auto_renewal, 'discountPercent', discount_percent, 'branchesCount', branches_count,
        'revision', revision, 'email', email, 'phone', phone, 'billingContact', billing_contact
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_sub_overview_library_status`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_subscriptions_overview_records
        DROP COLUMN IF EXISTS billing_contact, DROP COLUMN IF EXISTS phone, DROP COLUMN IF EXISTS email,
        DROP COLUMN IF EXISTS revision, DROP COLUMN IF EXISTS branches_count, DROP COLUMN IF EXISTS discount_percent,
        DROP COLUMN IF EXISTS auto_renewal, DROP COLUMN IF EXISTS grace_period_days, DROP COLUMN IF EXISTS renewal_date,
        DROP COLUMN IF EXISTS expires_at, DROP COLUMN IF EXISTS starts_at, DROP COLUMN IF EXISTS currency,
        DROP COLUMN IF EXISTS recurring_amount_minor, DROP COLUMN IF EXISTS mrr, DROP COLUMN IF EXISTS display_cycle,
        DROP COLUMN IF EXISTS billing_cycle, DROP COLUMN IF EXISTS display_status, DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS plan_name, DROP COLUMN IF EXISTS library_name, DROP COLUMN IF EXISTS plan_id, DROP COLUMN IF EXISTS library_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_failure_policies
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_billing_failure_policies
      SET payload = jsonb_build_object(
        'maxRetries', max_retries, 'retryIntervalHours', retry_interval_hours,
        'graceDaysBeforeSuspension', grace_days_before_suspension, 'autoSuspendOnFinalFailure', auto_suspend_on_final_failure,
        'notifyWhatsappOnFailure', notify_whatsapp_on_failure, 'notifyEmailOnFailure', notify_email_on_failure,
        'updatedAt', updated_at
      )
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_failure_policies
        DROP COLUMN IF EXISTS notify_email_on_failure, DROP COLUMN IF EXISTS notify_whatsapp_on_failure,
        DROP COLUMN IF EXISTS auto_suspend_on_final_failure, DROP COLUMN IF EXISTS grace_days_before_suspension,
        DROP COLUMN IF EXISTS retry_interval_hours, DROP COLUMN IF EXISTS max_retries
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_billing_invoices_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'invoiceNumber', invoice_number, 'libraryId', library_id, 'tenant', tenant,
        'legalName', legal_name, 'billingAddress', billing_address, 'cityStatePin', city_state_pin,
        'invoiceDate', invoice_date, 'dueDate', due_date, 'amount', amount, 'subtotal', subtotal,
        'discount', discount, 'cgst', cgst, 'sgst', sgst, 'igst', igst, 'taxType', tax_type,
        'status', status, 'method', method, 'gateway', gateway, 'gst', gst, 'phone', phone,
        'email', email, 'contact', contact, 'planName', plan_name, 'billingCycle', billing_cycle,
        'paidAmount', paid_amount, 'balanceDue', balance_due, 'retryCount', retry_count,
        'failureReason', failure_reason, 'webhookVerified', webhook_verified, 'creditNoteId', credit_note_id,
        'items', items, 'revision', revision, 'lateFeeApplied', late_fee_applied, 'utr', utr, 'date', invoice_date
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_billing_invoices_library_id`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_billing_invoices_status_cycle`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        DROP COLUMN IF EXISTS utr, DROP COLUMN IF EXISTS late_fee_applied,
        DROP COLUMN IF EXISTS revision, DROP COLUMN IF EXISTS items, DROP COLUMN IF EXISTS credit_note_id,
        DROP COLUMN IF EXISTS webhook_verified, DROP COLUMN IF EXISTS failure_reason, DROP COLUMN IF EXISTS retry_count,
        DROP COLUMN IF EXISTS balance_due, DROP COLUMN IF EXISTS paid_amount, DROP COLUMN IF EXISTS billing_cycle,
        DROP COLUMN IF EXISTS plan_name, DROP COLUMN IF EXISTS contact, DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS phone,
        DROP COLUMN IF EXISTS gst, DROP COLUMN IF EXISTS gateway, DROP COLUMN IF EXISTS method, DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS tax_type, DROP COLUMN IF EXISTS igst, DROP COLUMN IF EXISTS sgst, DROP COLUMN IF EXISTS cgst,
        DROP COLUMN IF EXISTS discount, DROP COLUMN IF EXISTS subtotal, DROP COLUMN IF EXISTS amount, DROP COLUMN IF EXISTS due_date,
        DROP COLUMN IF EXISTS invoice_date, DROP COLUMN IF EXISTS city_state_pin, DROP COLUMN IF EXISTS billing_address,
        DROP COLUMN IF EXISTS legal_name, DROP COLUMN IF EXISTS tenant, DROP COLUMN IF EXISTS library_id
    `);
  }
}
