// RESPONSIBILITY: Schema evolution migrating Batch 6 Superadmin tables (settings branding, settings general, settings library configuration, system health overview) from payload JSONB blobs to typed relational PostgreSQL columns.
// FLOW: TypeORM MigrationRunner -> PostgreSQL superadmin_settings_*, superadmin_system_health_overview_records tables.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSettingsAndHealthConvertToRelational1796600000015
  implements MigrationInterface
{
  name = 'SuperadminSettingsAndHealthConvertToRelational1796600000015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. superadmin_settings_branding_records (PK: branding_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_branding_records
        ADD COLUMN IF NOT EXISTS library_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS tagline text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS primary_color text NOT NULL DEFAULT '#1D4ED8',
        ADD COLUMN IF NOT EXISTS accent_color text NOT NULL DEFAULT '#F59E0B',
        ADD COLUMN IF NOT EXISTS logo_url text NULL,
        ADD COLUMN IF NOT EXISTS logo_file_name text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_settings_branding_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_settings_branding_records
          SET
            library_name = COALESCE(NULLIF(payload->>'libraryName', ''), library_name),
            tagline = COALESCE(NULLIF(payload->>'tagline', ''), tagline),
            primary_color = COALESCE(NULLIF(payload->>'primaryColor', ''), primary_color),
            accent_color = COALESCE(NULLIF(payload->>'accentColor', ''), accent_color),
            logo_url = COALESCE(NULLIF(payload->>'logoUrl', ''), logo_url),
            logo_file_name = COALESCE(NULLIF(payload->>'logoFileName', ''), logo_file_name)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_branding_records
        DROP COLUMN IF EXISTS payload
    `);

    // 2. superadmin_settings_general_records (PK: settings_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        ADD COLUMN IF NOT EXISTS platform_name text NOT NULL DEFAULT 'LibraryOS',
        ADD COLUMN IF NOT EXISTS platform_logo_url text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS favicon_url text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS support_email text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS support_phone text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR (₹)',
        ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Kolkata',
        ADD COLUMN IF NOT EXISTS default_language text NOT NULL DEFAULT 'en',
        ADD COLUMN IF NOT EXISTS branch_defaults jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS security_policy jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        ADD COLUMN IF NOT EXISTS upload_restrictions jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS maintenance jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS data_retention jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS subscription_grace jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS api_config jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS gst_tax_config jsonb NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_settings_general_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_settings_general_records
          SET
            platform_name = COALESCE(NULLIF(payload->'generalConfig'->>'platformName', ''), platform_name),
            platform_logo_url = COALESCE(payload->'generalConfig'->>'platformLogoUrl', platform_logo_url),
            favicon_url = COALESCE(payload->'generalConfig'->>'faviconUrl', favicon_url),
            support_email = COALESCE(payload->'generalConfig'->>'supportEmail', support_email),
            support_phone = COALESCE(payload->'generalConfig'->>'supportPhone', support_phone),
            currency = COALESCE(NULLIF(payload->'generalConfig'->>'currency', ''), currency),
            timezone = COALESCE(NULLIF(payload->'generalConfig'->>'timezone', ''), timezone),
            default_language = COALESCE(NULLIF(payload->'generalConfig'->>'defaultLanguage', ''), default_language),
            branch_defaults = COALESCE(payload->'branchDefaults', branch_defaults),
            security_policy = COALESCE(payload->'securityPolicy', security_policy),
            upload_restrictions = COALESCE(payload->'uploadRestrictions', upload_restrictions),
            maintenance = COALESCE(payload->'maintenance', maintenance),
            data_retention = COALESCE(payload->'dataRetention', data_retention),
            subscription_grace = COALESCE(payload->'subscriptionGrace', subscription_grace),
            api_config = COALESCE(payload->'apiConfig', api_config),
            gst_tax_config = COALESCE(payload->'gstTaxConfig', gst_tax_config)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        DROP COLUMN IF EXISTS payload
    `);

    // 3. superadmin_settings_library_config_records (PK: config_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS app_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS primary_color text NOT NULL DEFAULT '#2563EB',
        ADD COLUMN IF NOT EXISTS secondary_color text NOT NULL DEFAULT '#FACC15',
        ADD COLUMN IF NOT EXISTS logo_url text NULL,
        ADD COLUMN IF NOT EXISTS logo_file_name text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS grace_period integer NOT NULL DEFAULT 3,
        ADD COLUMN IF NOT EXISTS penalty_per_day numeric(10,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS enable_late_fees boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS days_before integer NOT NULL DEFAULT 7,
        ADD COLUMN IF NOT EXISTS enable_auto_suspend boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS enable_auto_restore boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS upi_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS upi_qr_url text NULL,
        ADD COLUMN IF NOT EXISTS upi_qr_file_name text NULL,
        ADD COLUMN IF NOT EXISTS accept_cash boolean NOT NULL DEFAULT true
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS accept_upi boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS accept_card boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS accept_bank boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS notifications_enabled boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS notification_channel text NOT NULL DEFAULT 'EMAIL'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS notification_sender_id text NULL,
        ADD COLUMN IF NOT EXISTS library_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS library_timezone text NOT NULL DEFAULT 'Asia/Kolkata',
        ADD COLUMN IF NOT EXISTS library_currency text NOT NULL DEFAULT 'INR'
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_settings_library_config_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_settings_library_config_records
          SET
            app_name = COALESCE(NULLIF(payload->>'appName', ''), app_name),
            primary_color = COALESCE(NULLIF(payload->>'primaryColor', ''), primary_color),
            secondary_color = COALESCE(NULLIF(payload->>'secondaryColor', ''), secondary_color),
            logo_url = COALESCE(NULLIF(payload->>'logoUrl', ''), logo_url),
            logo_file_name = COALESCE(NULLIF(payload->>'logoFileName', ''), logo_file_name),
            grace_period = COALESCE(NULLIF(payload->>'gracePeriod', '')::integer, grace_period),
            penalty_per_day = COALESCE(NULLIF(payload->>'penaltyPerDay', '')::numeric, penalty_per_day),
            enable_late_fees = COALESCE((payload->>'enableLateFees')::boolean, enable_late_fees),
            days_before = COALESCE(NULLIF(payload->>'daysBefore', '')::integer, days_before),
            enable_auto_suspend = COALESCE((payload->>'enableAutoSuspend')::boolean, enable_auto_suspend),
            enable_auto_restore = COALESCE((payload->>'enableAutoRestore')::boolean, enable_auto_restore),
            upi_id = COALESCE(NULLIF(payload->>'upiId', ''), upi_id),
            upi_qr_url = COALESCE(NULLIF(payload->>'upiQrUrl', ''), upi_qr_url),
            upi_qr_file_name = COALESCE(NULLIF(payload->>'upiQrFileName', ''), upi_qr_file_name),
            accept_cash = COALESCE((payload->>'acceptCash')::boolean, accept_cash),
            accept_upi = COALESCE((payload->>'acceptUpi')::boolean, accept_upi),
            accept_card = COALESCE((payload->>'acceptCard')::boolean, accept_card),
            accept_bank = COALESCE((payload->>'acceptBank')::boolean, accept_bank),
            notifications_enabled = COALESCE((payload->>'notificationsEnabled')::boolean, notifications_enabled),
            notification_channel = COALESCE(NULLIF(payload->>'notificationChannel', ''), notification_channel),
            notification_sender_id = COALESCE(NULLIF(payload->>'notificationSenderId', ''), notification_sender_id),
            library_name = COALESCE(NULLIF(payload->>'libraryName', ''), library_name),
            library_timezone = COALESCE(NULLIF(payload->>'libraryTimezone', ''), library_timezone),
            library_currency = COALESCE(NULLIF(payload->>'libraryCurrency', ''), library_currency)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        DROP COLUMN IF EXISTS payload
    `);

    // 4. superadmin_system_health_overview_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_system_health_overview_records
        ADD COLUMN IF NOT EXISTS api_rate_limiter boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS queue_workers boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS db_read_replica_router boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS webhook_egress boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS apm_distributed_tracing boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS maintenance_gate boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS deployments jsonb NOT NULL DEFAULT '[]'::jsonb
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_system_health_overview_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_system_health_overview_records
          SET
            api_rate_limiter = COALESCE((payload->>'apiRateLimiter')::boolean, api_rate_limiter),
            queue_workers = COALESCE((payload->>'queueWorkers')::boolean, queue_workers),
            db_read_replica_router = COALESCE((payload->>'dbReadReplicaRouter')::boolean, db_read_replica_router),
            webhook_egress = COALESCE((payload->>'webhookEgress')::boolean, webhook_egress),
            apm_distributed_tracing = COALESCE((payload->>'apmDistributedTracing')::boolean, apm_distributed_tracing),
            maintenance_gate = COALESCE((payload->>'maintenanceGate')::boolean, maintenance_gate),
            deployments = CASE WHEN jsonb_typeof(payload) = 'array' THEN payload ELSE deployments END
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_system_health_overview_records
        DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_system_health_overview_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_system_health_overview_records
      SET payload = CASE
        WHEN id = 'deployments' THEN deployments
        ELSE jsonb_build_object(
          'apiRateLimiter', api_rate_limiter,
          'queueWorkers', queue_workers,
          'dbReadReplicaRouter', db_read_replica_router,
          'webhookEgress', webhook_egress,
          'apmDistributedTracing', apm_distributed_tracing,
          'maintenanceGate', maintenance_gate
        )
      END
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_system_health_overview_records
        DROP COLUMN IF EXISTS deployments, DROP COLUMN IF EXISTS maintenance_gate,
        DROP COLUMN IF EXISTS apm_distributed_tracing, DROP COLUMN IF EXISTS webhook_egress,
        DROP COLUMN IF EXISTS db_read_replica_router, DROP COLUMN IF EXISTS queue_workers,
        DROP COLUMN IF EXISTS api_rate_limiter
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_settings_library_config_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'appName', app_name, 'primaryColor', primary_color, 'secondaryColor', secondary_color,
        'logoUrl', logo_url, 'logoFileName', logo_file_name, 'gracePeriod', grace_period,
        'penaltyPerDay', penalty_per_day, 'enableLateFees', enable_late_fees, 'daysBefore', days_before,
        'enableAutoSuspend', enable_auto_suspend, 'enableAutoRestore', enable_auto_restore,
        'upiId', upi_id, 'upiQrUrl', upi_qr_url, 'upiQrFileName', upi_qr_file_name,
        'acceptCash', accept_cash, 'acceptUpi', accept_upi, 'acceptCard', accept_card, 'acceptBank', accept_bank,
        'notificationsEnabled', notifications_enabled, 'notificationChannel', notification_channel,
        'notificationSenderId', notification_sender_id, 'libraryName', library_name,
        'libraryTimezone', library_timezone, 'libraryCurrency', library_currency, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_library_config_records
        DROP COLUMN IF EXISTS library_currency, DROP COLUMN IF EXISTS library_timezone, DROP COLUMN IF EXISTS library_name,
        DROP COLUMN IF EXISTS notification_sender_id, DROP COLUMN IF EXISTS notification_channel, DROP COLUMN IF EXISTS notifications_enabled,
        DROP COLUMN IF EXISTS accept_bank, DROP COLUMN IF EXISTS accept_card, DROP COLUMN IF EXISTS accept_upi, DROP COLUMN IF EXISTS accept_cash,
        DROP COLUMN IF EXISTS upi_qr_file_name, DROP COLUMN IF EXISTS upi_qr_url, DROP COLUMN IF EXISTS upi_id,
        DROP COLUMN IF EXISTS enable_auto_restore, DROP COLUMN IF EXISTS enable_auto_suspend, DROP COLUMN IF EXISTS days_before,
        DROP COLUMN IF EXISTS enable_late_fees, DROP COLUMN IF EXISTS penalty_per_day, DROP COLUMN IF EXISTS grace_period,
        DROP COLUMN IF EXISTS logo_file_name, DROP COLUMN IF EXISTS logo_url, DROP COLUMN IF EXISTS secondary_color,
        DROP COLUMN IF EXISTS primary_color, DROP COLUMN IF EXISTS app_name
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_settings_general_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'generalConfig', jsonb_build_object(
          'platformName', platform_name, 'platformLogoUrl', platform_logo_url, 'faviconUrl', favicon_url,
          'supportEmail', support_email, 'supportPhone', support_phone,
          'currency', currency, 'timezone', timezone, 'defaultLanguage', default_language
        ),
        'branchDefaults', branch_defaults, 'securityPolicy', security_policy,
        'uploadRestrictions', upload_restrictions, 'maintenance', maintenance,
        'dataRetention', data_retention, 'subscriptionGrace', subscription_grace,
        'apiConfig', api_config, 'gstTaxConfig', gst_tax_config, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_general_records
        DROP COLUMN IF EXISTS gst_tax_config, DROP COLUMN IF EXISTS api_config, DROP COLUMN IF EXISTS subscription_grace,
        DROP COLUMN IF EXISTS data_retention, DROP COLUMN IF EXISTS maintenance, DROP COLUMN IF EXISTS upload_restrictions,
        DROP COLUMN IF EXISTS security_policy, DROP COLUMN IF EXISTS branch_defaults, DROP COLUMN IF EXISTS default_language,
        DROP COLUMN IF EXISTS timezone, DROP COLUMN IF EXISTS currency, DROP COLUMN IF EXISTS support_phone,
        DROP COLUMN IF EXISTS support_email, DROP COLUMN IF EXISTS favicon_url, DROP COLUMN IF EXISTS platform_logo_url, DROP COLUMN IF EXISTS platform_name
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_branding_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_settings_branding_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'libraryName', library_name, 'tagline', tagline, 'primaryColor', primary_color,
        'accentColor', accent_color, 'logoUrl', logo_url, 'logoFileName', logo_file_name, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_settings_branding_records
        DROP COLUMN IF EXISTS logo_file_name, DROP COLUMN IF EXISTS logo_url, DROP COLUMN IF EXISTS accent_color,
        DROP COLUMN IF EXISTS primary_color, DROP COLUMN IF EXISTS tagline, DROP COLUMN IF EXISTS library_name
    `);
  }
}
