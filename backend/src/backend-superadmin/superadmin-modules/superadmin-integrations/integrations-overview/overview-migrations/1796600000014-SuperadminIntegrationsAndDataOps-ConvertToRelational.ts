// RESPONSIBILITY: Schema evolution migrating Batch 5 Superadmin tables (integrations webhooks, API keys, entitlements, rate limits, providers, deliveries, data archival policies, backup operations) from payload JSONB blobs to typed relational PostgreSQL columns.
// FLOW: TypeORM MigrationRunner -> PostgreSQL superadmin_webhooks_*, superadmin_api_*, superadmin_integration*, superadmin_data_*, superadmin_backup_* tables.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminIntegrationsAndDataOpsConvertToRelational1796600000014
  implements MigrationInterface
{
  name = 'SuperadminIntegrationsAndDataOpsConvertToRelational1796600000014';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. superadmin_webhooks_endpoints_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS url text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS description text NULL,
        ADD COLUMN IF NOT EXISTS secret_masked text NULL,
        ADD COLUMN IF NOT EXISTS events jsonb NOT NULL DEFAULT '[]'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS last_delivered_at text NULL,
        ADD COLUMN IF NOT EXISTS success_rate text NULL,
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_webhooks_endpoints_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_webhooks_endpoints_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            url = COALESCE(NULLIF(payload->>'url', ''), url),
            description = COALESCE(NULLIF(payload->>'description', ''), description),
            secret_masked = COALESCE(NULLIF(payload->>'secretMasked', ''), secret_masked),
            events = CASE WHEN jsonb_typeof(payload->'events') = 'array' THEN payload->'events' ELSE events END,
            enabled = COALESCE((payload->>'enabled')::boolean, enabled),
            last_delivered_at = COALESCE(NULLIF(payload->>'lastDeliveredAt', ''), last_delivered_at),
            success_rate = COALESCE(NULLIF(payload->>'successRate', ''), success_rate),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        DROP COLUMN IF EXISTS payload
    `);

    // 2. superadmin_api_access_keys_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_access_keys_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS label text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS key_prefix text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS key_hash text NULL,
        ADD COLUMN IF NOT EXISTS scopes jsonb NOT NULL DEFAULT '[]'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_access_keys_records
        ADD COLUMN IF NOT EXISTS ip_allowlist jsonb NULL,
        ADD COLUMN IF NOT EXISTS rate_limit_rpm integer NULL,
        ADD COLUMN IF NOT EXISTS last_used_at text NULL,
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE',
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_api_access_keys_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_api_access_keys_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            label = COALESCE(NULLIF(payload->>'label', ''), label),
            key_prefix = COALESCE(NULLIF(payload->>'keyPrefix', ''), key_prefix),
            key_hash = COALESCE(NULLIF(payload->>'keyHash', ''), key_hash),
            scopes = CASE WHEN jsonb_typeof(payload->'scopes') = 'array' THEN payload->'scopes' ELSE scopes END,
            ip_allowlist = CASE WHEN jsonb_typeof(payload->'ipAllowlist') = 'array' THEN payload->'ipAllowlist' ELSE ip_allowlist END,
            rate_limit_rpm = COALESCE(NULLIF(payload->>'rateLimitRpm', '')::integer, rate_limit_rpm),
            last_used_at = COALESCE(NULLIF(payload->>'lastUsedAt', ''), last_used_at),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_api_keys_library_status
      ON public.superadmin_api_access_keys_records (library_id, status)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_access_keys_records
        DROP COLUMN IF EXISTS payload
    `);

    // 3. superadmin_integration_entitlements_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integration_entitlements_records
        ADD COLUMN IF NOT EXISTS plan_code text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS provider_key text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS allowed boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_integration_entitlements_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_integration_entitlements_records
          SET
            plan_code = COALESCE(NULLIF(payload->>'planCode', ''), plan_code),
            provider_key = COALESCE(NULLIF(payload->>'providerKey', ''), provider_key),
            allowed = COALESCE((payload->>'allowed')::boolean, allowed)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_integration_entitlements_plan_provider
      ON public.superadmin_integration_entitlements_records (plan_code, provider_key)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integration_entitlements_records
        DROP COLUMN IF EXISTS payload
    `);

    // 4. superadmin_api_rate_limits_records (PK: plan_code)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_rate_limits_records
        ADD COLUMN IF NOT EXISTS requests_per_minute integer NOT NULL DEFAULT 60,
        ADD COLUMN IF NOT EXISTS burst_limit integer NOT NULL DEFAULT 100,
        ADD COLUMN IF NOT EXISTS daily_quota integer NULL,
        ADD COLUMN IF NOT EXISTS enforce_ip_allowlist boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS global_ip_allowlist jsonb NOT NULL DEFAULT '[]'::jsonb
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_api_rate_limits_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_api_rate_limits_records
          SET
            requests_per_minute = COALESCE(NULLIF(payload->>'requestsPerMinute', '')::integer, requests_per_minute),
            burst_limit = COALESCE(NULLIF(payload->>'burstLimit', '')::integer, burst_limit),
            daily_quota = COALESCE(NULLIF(payload->>'dailyQuota', '')::integer, daily_quota),
            enforce_ip_allowlist = COALESCE((payload->>'enforceIpAllowlist')::boolean, enforce_ip_allowlist),
            global_ip_allowlist = CASE WHEN jsonb_typeof(payload->'globalIpAllowlist') = 'array' THEN payload->'globalIpAllowlist' ELSE global_ip_allowlist END
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_rate_limits_records
        DROP COLUMN IF EXISTS payload
    `);

    // 5. superadmin_integrations_providers_records (PK: provider_key)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS environment text NOT NULL DEFAULT 'SANDBOX',
        ADD COLUMN IF NOT EXISTS name text NULL,
        ADD COLUMN IF NOT EXISTS category text NULL,
        ADD COLUMN IF NOT EXISTS credentials_masked jsonb NULL,
        ADD COLUMN IF NOT EXISTS notes text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_integrations_providers_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_integrations_providers_records
          SET
            enabled = COALESCE((payload->>'enabled')::boolean, enabled),
            environment = COALESCE(NULLIF(payload->>'environment', ''), environment),
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            category = COALESCE(NULLIF(payload->>'category', ''), category),
            credentials_masked = COALESCE(payload->'credentialsMasked', credentials_masked),
            notes = COALESCE(NULLIF(payload->>'notes', ''), notes)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        DROP COLUMN IF EXISTS payload
    `);

    // 6. superadmin_webhook_deliveries_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhook_deliveries_records
        ADD COLUMN IF NOT EXISTS endpoint_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'FAILED',
        ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS last_attempt_at text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhook_deliveries_records
        ADD COLUMN IF NOT EXISTS target_url text NULL,
        ADD COLUMN IF NOT EXISTS status_code integer NULL,
        ADD COLUMN IF NOT EXISTS error_message text NULL,
        ADD COLUMN IF NOT EXISTS max_attempts integer NULL,
        ADD COLUMN IF NOT EXISTS payload_snippet text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_webhook_deliveries_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_webhook_deliveries_records
          SET
            endpoint_id = COALESCE(NULLIF(payload->>'endpointId', ''), endpoint_id),
            event_type = COALESCE(NULLIF(payload->>'eventType', ''), event_type),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            attempt_count = COALESCE(NULLIF(payload->>'attemptCount', '')::integer, attempt_count),
            last_attempt_at = COALESCE(NULLIF(payload->>'lastAttemptAt', ''), last_attempt_at),
            target_url = COALESCE(NULLIF(payload->>'targetUrl', ''), target_url),
            status_code = COALESCE(NULLIF(payload->>'statusCode', '')::integer, status_code),
            error_message = COALESCE(NULLIF(payload->>'errorMessage', ''), error_message),
            max_attempts = COALESCE(NULLIF(payload->>'maxAttempts', '')::integer, max_attempts),
            payload_snippet = COALESCE(NULLIF(payload->>'payloadSnippet', ''), payload_snippet)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_webhook_deliveries_status
      ON public.superadmin_webhook_deliveries_records (status)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhook_deliveries_records
        DROP COLUMN IF EXISTS payload
    `);

    // 7. superadmin_data_archival_policies_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        ADD COLUMN IF NOT EXISTS archive_after_days integer NOT NULL DEFAULT 365,
        ADD COLUMN IF NOT EXISTS purge_after_days integer NOT NULL DEFAULT 1095,
        ADD COLUMN IF NOT EXISTS legal_hold_enabled boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS rule_id text NULL,
        ADD COLUMN IF NOT EXISTS entity_type text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        ADD COLUMN IF NOT EXISTS description text NULL,
        ADD COLUMN IF NOT EXISTS retention_period_days integer NULL,
        ADD COLUMN IF NOT EXISTS post_retention_action text NULL,
        ADD COLUMN IF NOT EXISTS target_storage_tier text NULL,
        ADD COLUMN IF NOT EXISTS is_enabled boolean NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        ADD COLUMN IF NOT EXISTS legal_hold_count integer NULL,
        ADD COLUMN IF NOT EXISTS auto_purge_schedule text NULL,
        ADD COLUMN IF NOT EXISTS last_run_at text NULL,
        ADD COLUMN IF NOT EXISTS next_run_at text NULL,
        ADD COLUMN IF NOT EXISTS record_id text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        ADD COLUMN IF NOT EXISTS status text NULL,
        ADD COLUMN IF NOT EXISTS legal_hold boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS reason text NULL,
        ADD COLUMN IF NOT EXISTS actor_id text NULL,
        ADD COLUMN IF NOT EXISTS title text NULL,
        ADD COLUMN IF NOT EXISTS summary text NULL,
        ADD COLUMN IF NOT EXISTS tenant_name text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_data_archival_policies_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_data_archival_policies_records
          SET
            archive_after_days = COALESCE(NULLIF(payload->>'archiveAfterDays', '')::integer, archive_after_days),
            purge_after_days = COALESCE(NULLIF(payload->>'purgeAfterDays', '')::integer, purge_after_days),
            legal_hold_enabled = COALESCE((payload->>'legalHoldEnabled')::boolean, legal_hold_enabled),
            rule_id = COALESCE(NULLIF(payload->>'id', ''), rule_id),
            entity_type = COALESCE(NULLIF(payload->>'entityType', ''), entity_type),
            description = COALESCE(NULLIF(payload->>'description', ''), description),
            retention_period_days = COALESCE(NULLIF(payload->>'retentionPeriodDays', '')::integer, retention_period_days),
            post_retention_action = COALESCE(NULLIF(payload->>'postRetentionAction', ''), post_retention_action),
            target_storage_tier = COALESCE(NULLIF(payload->>'targetStorageTier', ''), target_storage_tier),
            is_enabled = COALESCE((payload->>'isEnabled')::boolean, is_enabled),
            legal_hold_count = COALESCE(NULLIF(payload->>'legalHoldCount', '')::integer, legal_hold_count),
            auto_purge_schedule = COALESCE(NULLIF(payload->>'autoPurgeSchedule', ''), auto_purge_schedule),
            last_run_at = COALESCE(NULLIF(payload->>'lastRunAt', ''), last_run_at),
            next_run_at = COALESCE(NULLIF(payload->>'nextRunAt', ''), next_run_at),
            record_id = COALESCE(NULLIF(payload->>'recordId', ''), record_id),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            legal_hold = COALESCE((payload->>'legalHold')::boolean, legal_hold),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            actor_id = COALESCE(NULLIF(payload->>'actorId', ''), actor_id),
            title = COALESCE(NULLIF(payload->>'title', ''), title),
            summary = COALESCE(NULLIF(payload->>'summary', ''), summary),
            tenant_name = COALESCE(NULLIF(payload->>'tenantName', ''), tenant_name)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        DROP COLUMN IF EXISTS payload
    `);

    // 8. superadmin_backup_operations_records (PK: id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS kind text NULL,
        ADD COLUMN IF NOT EXISTS name text NULL,
        ADD COLUMN IF NOT EXISTS frequency text NULL,
        ADD COLUMN IF NOT EXISTS cron_expression text NULL,
        ADD COLUMN IF NOT EXISTS enabled boolean NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS is_active boolean NULL,
        ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT 'FULL',
        ADD COLUMN IF NOT EXISTS storage_target text NULL,
        ADD COLUMN IF NOT EXISTS retention_days integer NULL,
        ADD COLUMN IF NOT EXISTS encryption_standard text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS library_id text NULL,
        ADD COLUMN IF NOT EXISTS snapshot_label text NULL,
        ADD COLUMN IF NOT EXISTS dual_cloud_sync boolean NULL,
        ADD COLUMN IF NOT EXISTS include_audit_logs boolean NULL,
        ADD COLUMN IF NOT EXISTS reason text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS last_run_timestamp text NULL,
        ADD COLUMN IF NOT EXISTS last_run_status text NULL,
        ADD COLUMN IF NOT EXISTS next_run_timestamp text NULL,
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'QUEUED',
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS snapshot_id text NULL,
        ADD COLUMN IF NOT EXISTS snapshot_name text NULL,
        ADD COLUMN IF NOT EXISTS snapshot_number text NULL,
        ADD COLUMN IF NOT EXISTS backup_type text NULL,
        ADD COLUMN IF NOT EXISTS encryption_mode text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS encryption_algorithm text NULL,
        ADD COLUMN IF NOT EXISTS dual_region_sync boolean NULL,
        ADD COLUMN IF NOT EXISTS actor_id text NULL,
        ADD COLUMN IF NOT EXISTS actor_role text NULL,
        ADD COLUMN IF NOT EXISTS verification_status text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS size_bytes bigint NULL,
        ADD COLUMN IF NOT EXISTS sha256_checksum text NULL,
        ADD COLUMN IF NOT EXISTS storage_location text NULL,
        ADD COLUMN IF NOT EXISTS retention_expires_at text NULL,
        ADD COLUMN IF NOT EXISTS total_records integer NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS database_version text NULL,
        ADD COLUMN IF NOT EXISTS schema_migration_version text NULL,
        ADD COLUMN IF NOT EXISTS target_library_name text NULL,
        ADD COLUMN IF NOT EXISTS duration_seconds integer NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_backup_operations_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_backup_operations_records
          SET
            kind = COALESCE(NULLIF(payload->>'kind', ''), kind),
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            frequency = COALESCE(NULLIF(payload->>'frequency', ''), frequency),
            cron_expression = COALESCE(NULLIF(payload->>'cronExpression', ''), cron_expression),
            enabled = COALESCE((payload->>'enabled')::boolean, enabled),
            is_active = COALESCE((payload->>'isActive')::boolean, is_active),
            scope = COALESCE(NULLIF(payload->>'scope', ''), scope),
            storage_target = COALESCE(NULLIF(payload->>'storageTarget', ''), storage_target),
            retention_days = COALESCE(NULLIF(payload->>'retentionDays', '')::integer, retention_days),
            encryption_standard = COALESCE(NULLIF(payload->>'encryptionStandard', ''), encryption_standard),
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            snapshot_label = COALESCE(NULLIF(payload->>'snapshotLabel', ''), snapshot_label),
            dual_cloud_sync = COALESCE((payload->>'dualCloudSync')::boolean, dual_cloud_sync),
            include_audit_logs = COALESCE((payload->>'includeAuditLogs')::boolean, include_audit_logs),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            last_run_timestamp = COALESCE(NULLIF(payload->>'lastRunTimestamp', ''), last_run_timestamp),
            last_run_status = COALESCE(NULLIF(payload->>'lastRunStatus', ''), last_run_status),
            next_run_timestamp = COALESCE(NULLIF(payload->>'nextRunTimestamp', ''), next_run_timestamp),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at),
            snapshot_id = COALESCE(NULLIF(payload->>'snapshotId', ''), snapshot_id),
            snapshot_name = COALESCE(NULLIF(payload->>'snapshotName', ''), snapshot_name),
            snapshot_number = COALESCE(NULLIF(payload->>'snapshotNumber', ''), snapshot_number),
            backup_type = COALESCE(NULLIF(payload->>'backupType', ''), backup_type),
            encryption_mode = COALESCE(NULLIF(payload->>'encryptionMode', ''), encryption_mode),
            encryption_algorithm = COALESCE(NULLIF(payload->>'encryptionAlgorithm', ''), encryption_algorithm),
            dual_region_sync = COALESCE((payload->>'dualRegionSync')::boolean, dual_region_sync),
            actor_id = COALESCE(NULLIF(payload->>'actorId', ''), actor_id),
            actor_role = COALESCE(NULLIF(payload->>'actorRole', ''), actor_role),
            verification_status = COALESCE(NULLIF(payload->>'verificationStatus', ''), verification_status),
            size_bytes = COALESCE(NULLIF(payload->>'sizeBytes', '')::bigint, size_bytes),
            sha256_checksum = COALESCE(NULLIF(payload->>'sha256Checksum', ''), NULLIF(payload->>'checksum', ''), sha256_checksum),
            storage_location = COALESCE(NULLIF(payload->>'storageLocation', ''), storage_location),
            retention_expires_at = COALESCE(NULLIF(payload->>'retentionExpiresAt', ''), retention_expires_at),
            total_records = COALESCE(NULLIF(payload->>'totalRecords', '')::integer, total_records),
            database_version = COALESCE(NULLIF(payload->>'databaseVersion', ''), database_version),
            schema_migration_version = COALESCE(NULLIF(payload->>'schemaMigrationVersion', ''), schema_migration_version),
            target_library_name = COALESCE(NULLIF(payload->>'targetLibraryName', ''), NULLIF(payload->>'tenantName', ''), target_library_name),
            duration_seconds = COALESCE(NULLIF(payload->>'durationSeconds', '')::integer, duration_seconds)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_backup_ops_kind_status
      ON public.superadmin_backup_operations_records (kind, status)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_backup_operations_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'kind', kind, 'name', name, 'frequency', frequency, 'cronExpression', cron_expression,
        'enabled', enabled, 'isActive', is_active, 'scope', scope, 'storageTarget', storage_target,
        'retentionDays', retention_days, 'encryptionStandard', encryption_standard, 'libraryId', library_id,
        'snapshotLabel', snapshot_label, 'dualCloudSync', dual_cloud_sync, 'includeAuditLogs', include_audit_logs,
        'reason', reason, 'lastRunTimestamp', last_run_timestamp, 'lastRunStatus', last_run_status,
        'nextRunTimestamp', next_run_timestamp, 'status', status, 'createdAt', created_at, 'updatedAt', updated_at,
        'snapshotId', snapshot_id, 'snapshotName', snapshot_name, 'snapshotNumber', snapshot_number,
        'backupType', backup_type, 'encryptionMode', encryption_mode, 'encryptionAlgorithm', encryption_algorithm,
        'dualRegionSync', dual_region_sync, 'actorId', actor_id, 'actorRole', actor_role,
        'verificationStatus', verification_status, 'sizeBytes', size_bytes, 'sha256Checksum', sha256_checksum,
        'storageLocation', storage_location, 'retentionExpiresAt', retention_expires_at,
        'totalRecords', total_records, 'databaseVersion', database_version,
        'schemaMigrationVersion', schema_migration_version, 'targetLibraryName', target_library_name,
        'durationSeconds', duration_seconds
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_backup_ops_kind_status`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_backup_operations_records
        DROP COLUMN IF EXISTS duration_seconds, DROP COLUMN IF EXISTS target_library_name,
        DROP COLUMN IF EXISTS schema_migration_version, DROP COLUMN IF EXISTS database_version,
        DROP COLUMN IF EXISTS total_records, DROP COLUMN IF EXISTS retention_expires_at,
        DROP COLUMN IF EXISTS storage_location, DROP COLUMN IF EXISTS sha256_checksum,
        DROP COLUMN IF EXISTS size_bytes, DROP COLUMN IF EXISTS verification_status,
        DROP COLUMN IF EXISTS actor_role, DROP COLUMN IF EXISTS actor_id,
        DROP COLUMN IF EXISTS dual_region_sync, DROP COLUMN IF EXISTS encryption_algorithm,
        DROP COLUMN IF EXISTS encryption_mode, DROP COLUMN IF EXISTS backup_type,
        DROP COLUMN IF EXISTS snapshot_number, DROP COLUMN IF EXISTS snapshot_name,
        DROP COLUMN IF EXISTS snapshot_id, DROP COLUMN IF EXISTS created_at,
        DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS next_run_timestamp,
        DROP COLUMN IF EXISTS last_run_status, DROP COLUMN IF EXISTS last_run_timestamp,
        DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS include_audit_logs,
        DROP COLUMN IF EXISTS dual_cloud_sync, DROP COLUMN IF EXISTS snapshot_label,
        DROP COLUMN IF EXISTS library_id, DROP COLUMN IF EXISTS encryption_standard,
        DROP COLUMN IF EXISTS retention_days, DROP COLUMN IF EXISTS storage_target,
        DROP COLUMN IF EXISTS scope, DROP COLUMN IF EXISTS is_active, DROP COLUMN IF EXISTS enabled,
        DROP COLUMN IF EXISTS cron_expression, DROP COLUMN IF EXISTS frequency, DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS kind
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_data_archival_policies_records
      SET payload = CASE
        WHEN id LIKE 'rule:%' THEN jsonb_strip_nulls(jsonb_build_object(
          'id', COALESCE(rule_id, substring(id from 6)), 'entityType', entity_type, 'description', description,
          'retentionPeriodDays', retention_period_days, 'postRetentionAction', post_retention_action,
          'targetStorageTier', target_storage_tier, 'isEnabled', is_enabled, 'legalHoldCount', legal_hold_count,
          'autoPurgeSchedule', auto_purge_schedule, 'lastRunAt', last_run_at, 'nextRunAt', next_run_at,
          'archiveAfterDays', archive_after_days, 'purgeAfterDays', purge_after_days,
          'legalHoldEnabled', legal_hold_enabled, 'updatedAt', updated_at
        ))
        WHEN id LIKE 'record:%' THEN jsonb_strip_nulls(jsonb_build_object(
          'recordId', COALESCE(record_id, substring(id from 8)), 'status', status, 'legalHold', legal_hold,
          'reason', reason, 'actorId', actor_id, 'updatedAt', updated_at
        ))
        ELSE jsonb_build_object(
          'archiveAfterDays', archive_after_days, 'purgeAfterDays', purge_after_days,
          'legalHoldEnabled', legal_hold_enabled, 'updatedAt', updated_at
        )
      END
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_data_archival_policies_records
        DROP COLUMN IF EXISTS tenant_name, DROP COLUMN IF EXISTS summary, DROP COLUMN IF EXISTS title,
        DROP COLUMN IF EXISTS actor_id, DROP COLUMN IF EXISTS reason, DROP COLUMN IF EXISTS legal_hold,
        DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS record_id, DROP COLUMN IF EXISTS next_run_at,
        DROP COLUMN IF EXISTS last_run_at, DROP COLUMN IF EXISTS auto_purge_schedule,
        DROP COLUMN IF EXISTS legal_hold_count, DROP COLUMN IF EXISTS is_enabled,
        DROP COLUMN IF EXISTS target_storage_tier, DROP COLUMN IF EXISTS post_retention_action,
        DROP COLUMN IF EXISTS retention_period_days, DROP COLUMN IF EXISTS description,
        DROP COLUMN IF EXISTS entity_type, DROP COLUMN IF EXISTS rule_id,
        DROP COLUMN IF EXISTS legal_hold_enabled, DROP COLUMN IF EXISTS purge_after_days, DROP COLUMN IF EXISTS archive_after_days
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhook_deliveries_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_webhook_deliveries_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'endpointId', endpoint_id, 'eventType', event_type, 'status', status,
        'attemptCount', attempt_count, 'lastAttemptAt', last_attempt_at, 'targetUrl', target_url,
        'statusCode', status_code, 'errorMessage', error_message, 'maxAttempts', max_attempts,
        'payloadSnippet', payload_snippet
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_webhook_deliveries_status`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhook_deliveries_records
        DROP COLUMN IF EXISTS payload_snippet, DROP COLUMN IF EXISTS max_attempts, DROP COLUMN IF EXISTS error_message,
        DROP COLUMN IF EXISTS status_code, DROP COLUMN IF EXISTS target_url, DROP COLUMN IF EXISTS last_attempt_at,
        DROP COLUMN IF EXISTS attempt_count, DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS event_type, DROP COLUMN IF EXISTS endpoint_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_integrations_providers_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'providerKey', provider_key, 'enabled', enabled, 'environment', environment,
        'name', name, 'category', category, 'credentialsMasked', credentials_masked,
        'notes', notes, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        DROP COLUMN IF EXISTS notes, DROP COLUMN IF EXISTS credentials_masked, DROP COLUMN IF EXISTS category,
        DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS environment, DROP COLUMN IF EXISTS enabled
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_rate_limits_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_api_rate_limits_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'planCode', plan_code, 'requestsPerMinute', requests_per_minute, 'burstLimit', burst_limit,
        'dailyQuota', daily_quota, 'enforceIpAllowlist', enforce_ip_allowlist,
        'globalIpAllowlist', global_ip_allowlist, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_rate_limits_records
        DROP COLUMN IF EXISTS global_ip_allowlist, DROP COLUMN IF EXISTS enforce_ip_allowlist,
        DROP COLUMN IF EXISTS daily_quota, DROP COLUMN IF EXISTS burst_limit, DROP COLUMN IF EXISTS requests_per_minute
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_integration_entitlements_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_integration_entitlements_records
      SET payload = jsonb_build_object(
        'planCode', plan_code, 'providerKey', provider_key, 'allowed', allowed, 'updatedAt', updated_at
      )
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_integration_entitlements_plan_provider`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integration_entitlements_records
        DROP COLUMN IF EXISTS allowed, DROP COLUMN IF EXISTS provider_key, DROP COLUMN IF EXISTS plan_code
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_access_keys_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_api_access_keys_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'libraryId', library_id, 'label', label, 'keyPrefix', key_prefix,
        'keyHash', key_hash, 'scopes', scopes, 'ipAllowlist', ip_allowlist,
        'rateLimitRpm', rate_limit_rpm, 'lastUsedAt', last_used_at, 'status', status, 'createdAt', created_at
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_api_keys_library_status`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_api_access_keys_records
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS last_used_at,
        DROP COLUMN IF EXISTS rate_limit_rpm, DROP COLUMN IF EXISTS ip_allowlist, DROP COLUMN IF EXISTS scopes,
        DROP COLUMN IF EXISTS key_hash, DROP COLUMN IF EXISTS key_prefix, DROP COLUMN IF EXISTS label, DROP COLUMN IF EXISTS library_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_webhooks_endpoints_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'libraryId', library_id, 'url', url, 'description', description,
        'secretMasked', secret_masked, 'events', events, 'enabled', enabled,
        'lastDeliveredAt', last_delivered_at, 'successRate', success_rate, 'createdAt', created_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS success_rate, DROP COLUMN IF EXISTS last_delivered_at,
        DROP COLUMN IF EXISTS enabled, DROP COLUMN IF EXISTS events, DROP COLUMN IF EXISTS secret_masked,
        DROP COLUMN IF EXISTS description, DROP COLUMN IF EXISTS url, DROP COLUMN IF EXISTS library_id
    `);
  }
}
