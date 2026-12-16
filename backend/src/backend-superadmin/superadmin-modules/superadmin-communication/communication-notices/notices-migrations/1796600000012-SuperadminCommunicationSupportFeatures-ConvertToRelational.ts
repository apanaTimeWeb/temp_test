// RESPONSIBILITY: Schema evolution migrating Batch 3 Superadmin tables (communication notices, notifications dispatch & templates, support tickets, features overview & tenant overrides) from payload JSONB blobs to typed relational PostgreSQL columns.
// FLOW: TypeORM MigrationRunner -> PostgreSQL superadmin_communication_*, superadmin_notifications_*, superadmin_support_*, superadmin_features_* tables.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminCommunicationSupportFeaturesConvertToRelational1796600000012
  implements MigrationInterface
{
  name = 'SuperadminCommunicationSupportFeaturesConvertToRelational1796600000012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. superadmin_communication_notices_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS message text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS valid_till text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS target_libraries_count integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        ADD COLUMN IF NOT EXISTS posted_by text NULL,
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS last_broadcast_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'STANDARD',
        ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Operational Bulletin'
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_communication_notices_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_communication_notices_records
          SET
            title = COALESCE(NULLIF(payload->>'title', ''), title),
            message = COALESCE(NULLIF(payload->>'message', ''), NULLIF(payload->>'body', ''), NULLIF(payload->>'content', ''), message),
            valid_till = COALESCE(NULLIF(payload->>'validTill', ''), valid_till),
            target_libraries_count = COALESCE(NULLIF(payload->>'targetLibrariesCount', '')::integer, target_libraries_count),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            posted_by = COALESCE(NULLIF(payload->>'postedBy', ''), posted_by),
            created_at = COALESCE(NULLIF(payload->>'publishedAt', '')::timestamptz, NULLIF(payload->>'createdAt', '')::timestamptz, created_at),
            last_broadcast_at = COALESCE(NULLIF(payload->>'lastBroadcastAt', '')::timestamptz, last_broadcast_at),
            priority = COALESCE(NULLIF(payload->>'priority', ''), priority),
            category = COALESCE(NULLIF(payload->>'category', ''), category)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_comm_notices_status_updated
      ON public.superadmin_communication_notices_records (status, updated_at DESC)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        DROP COLUMN IF EXISTS payload
    `);

    // 2. superadmin_notifications_dispatch_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS message text NULL,
        ADD COLUMN IF NOT EXISTS target_scope text NOT NULL DEFAULT 'GLOBAL',
        ADD COLUMN IF NOT EXISTS target_account_id text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        ADD COLUMN IF NOT EXISTS target_role text NULL,
        ADD COLUMN IF NOT EXISTS target_account jsonb NULL,
        ADD COLUMN IF NOT EXISTS target_recipient jsonb NULL,
        ADD COLUMN IF NOT EXISTS channels jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'NORMAL'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'QUEUED',
        ADD COLUMN IF NOT EXISTS failure_reason text NULL,
        ADD COLUMN IF NOT EXISTS retry_count integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS max_retries integer NULL,
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        ADD COLUMN IF NOT EXISTS sent_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS delivered_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS last_retry_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS idempotency_key text NULL,
        ADD COLUMN IF NOT EXISTS is_read boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_notifications_dispatch_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_notifications_dispatch_records
          SET
            category = COALESCE(NULLIF(payload->>'category', ''), category),
            title = COALESCE(NULLIF(payload->>'title', ''), title),
            message = COALESCE(NULLIF(payload->>'message', ''), message),
            target_scope = COALESCE(NULLIF(payload->>'targetScope', ''), target_scope),
            target_account_id = COALESCE(NULLIF(payload->>'targetAccountId', ''), target_account_id),
            target_role = COALESCE(NULLIF(payload->>'targetRole', ''), target_role),
            target_account = COALESCE(payload->'targetAccount', target_account),
            target_recipient = COALESCE(payload->'targetRecipient', target_recipient),
            channels = CASE WHEN jsonb_typeof(payload->'channels') = 'array' THEN payload->'channels' ELSE channels END,
            priority = COALESCE(NULLIF(payload->>'priority', ''), priority),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            failure_reason = COALESCE(NULLIF(payload->>'failureReason', ''), failure_reason),
            retry_count = COALESCE(NULLIF(payload->>'retryCount', '')::integer, retry_count),
            max_retries = COALESCE(NULLIF(payload->>'maxRetries', '')::integer, max_retries),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at),
            sent_at = COALESCE(NULLIF(payload->>'sentAt', '')::timestamptz, sent_at),
            delivered_at = COALESCE(NULLIF(payload->>'deliveredAt', '')::timestamptz, delivered_at),
            last_retry_at = COALESCE(NULLIF(payload->>'lastRetryAt', '')::timestamptz, last_retry_at),
            idempotency_key = COALESCE(NULLIF(payload->>'idempotencyKey', ''), idempotency_key),
            is_read = COALESCE((payload->>'read')::boolean, is_read)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_notif_dispatch_status_scope
      ON public.superadmin_notifications_dispatch_records (status, target_scope, category)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        DROP COLUMN IF EXISTS payload
    `);

    // 3. superadmin_notifications_templates_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_templates_records
        ADD COLUMN IF NOT EXISTS category text NULL,
        ADD COLUMN IF NOT EXISTS name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS default_priority text NOT NULL DEFAULT 'NORMAL',
        ADD COLUMN IF NOT EXISTS supported_channels jsonb NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_templates_records
        ADD COLUMN IF NOT EXISTS variables jsonb NULL,
        ADD COLUMN IF NOT EXISTS channel_templates jsonb NULL,
        ADD COLUMN IF NOT EXISTS last_modified text NULL,
        ADD COLUMN IF NOT EXISTS modified_by text NULL,
        ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_notifications_templates_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_notifications_templates_records
          SET
            category = COALESCE(NULLIF(payload->>'category', ''), category),
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            description = COALESCE(NULLIF(payload->>'description', ''), description),
            default_priority = COALESCE(NULLIF(payload->>'defaultPriority', ''), default_priority),
            supported_channels = COALESCE(payload->'supportedChannels', supported_channels),
            variables = COALESCE(payload->'variables', variables),
            channel_templates = COALESCE(payload->'channelTemplates', channel_templates),
            last_modified = COALESCE(NULLIF(payload->>'lastModified', ''), last_modified),
            modified_by = COALESCE(NULLIF(payload->>'modifiedBy', ''), modified_by),
            active = COALESCE((payload->>'active')::boolean, active)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_templates_records
        DROP COLUMN IF EXISTS payload
    `);

    // 4. superadmin_support_tickets_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS library_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS tenant_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'Medium',
        ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS description text NULL,
        ADD COLUMN IF NOT EXISTS contact text NULL,
        ADD COLUMN IF NOT EXISTS phone text NULL,
        ADD COLUMN IF NOT EXISTS email text NULL,
        ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Open'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS assigned_to text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS escalated_to text NULL,
        ADD COLUMN IF NOT EXISTS escalation jsonb NULL,
        ADD COLUMN IF NOT EXISTS resolution_notes text NULL,
        ADD COLUMN IF NOT EXISTS resolution jsonb NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS internal_notes jsonb NULL,
        ADD COLUMN IF NOT EXISTS attachments_list jsonb NULL,
        ADD COLUMN IF NOT EXISTS time_limited_access jsonb NULL,
        ADD COLUMN IF NOT EXISTS messages jsonb NULL,
        ADD COLUMN IF NOT EXISTS replies integer NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS has_attachment boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS sla_breach boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT NOW()
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_support_tickets_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_support_tickets_records
          SET
            library_id = COALESCE(NULLIF(payload->>'libraryId', ''), library_id),
            tenant_name = COALESCE(NULLIF(payload->>'tenantName', ''), tenant_name),
            category = COALESCE(NULLIF(payload->>'category', ''), category),
            priority = COALESCE(NULLIF(payload->>'priority', ''), priority),
            subject = COALESCE(NULLIF(payload->>'subject', ''), subject),
            description = COALESCE(NULLIF(payload->>'desc', ''), description),
            contact = COALESCE(NULLIF(payload->>'contact', ''), contact),
            phone = COALESCE(NULLIF(payload->>'phone', ''), phone),
            email = COALESCE(NULLIF(payload->>'email', ''), email),
            status = COALESCE(NULLIF(payload->>'status', ''), status),
            assigned_to = COALESCE(NULLIF(payload->>'assignedTo', ''), assigned_to),
            escalated_to = COALESCE(NULLIF(payload->>'escalatedTo', ''), escalated_to),
            escalation = COALESCE(payload->'escalation', escalation),
            resolution_notes = COALESCE(NULLIF(payload->>'resolutionNotes', ''), resolution_notes),
            resolution = COALESCE(payload->'resolution', resolution),
            internal_notes = COALESCE(payload->'internalNotes', internal_notes),
            attachments_list = COALESCE(payload->'attachmentsList', attachments_list),
            time_limited_access = COALESCE(payload->'timeLimitedAccess', time_limited_access),
            messages = COALESCE(payload->'messages', messages),
            replies = COALESCE(NULLIF(payload->>'replies', '')::integer, replies),
            has_attachment = COALESCE((payload->>'hasAttachment')::boolean, has_attachment),
            sla_breach = COALESCE((payload->>'slaBreach')::boolean, sla_breach),
            created_at = COALESCE(NULLIF(payload->>'createdAt', '')::timestamptz, created_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_support_tickets_status_priority
      ON public.superadmin_support_tickets_records (status, priority, sla_breach)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        DROP COLUMN IF EXISTS payload
    `);

    // 5. superadmin_features_overview_records (PK: module_id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        ADD COLUMN IF NOT EXISTS module_key text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'core',
        ADD COLUMN IF NOT EXISTS min_plan_tier text NOT NULL DEFAULT 'Starter'
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        ADD COLUMN IF NOT EXISTS api_endpoints jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS platform_default boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS starter_plan_allowed boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS professional_plan_allowed boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS enterprise_plan_allowed boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_features_overview_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_features_overview_records
          SET
            module_key = COALESCE(NULLIF(payload->>'key', ''), module_key),
            name = COALESCE(NULLIF(payload->>'name', ''), name),
            description = COALESCE(NULLIF(payload->>'description', ''), description),
            category = COALESCE(NULLIF(payload->>'category', ''), category),
            min_plan_tier = COALESCE(NULLIF(payload->>'minPlanTier', ''), min_plan_tier),
            api_endpoints = CASE WHEN jsonb_typeof(payload->'apiEndpoints') = 'array' THEN payload->'apiEndpoints' ELSE api_endpoints END,
            platform_default = COALESCE((payload->>'platformDefault')::boolean, platform_default),
            starter_plan_allowed = COALESCE((payload->>'starterPlanAllowed')::boolean, starter_plan_allowed),
            professional_plan_allowed = COALESCE((payload->>'professionalPlanAllowed')::boolean, professional_plan_allowed),
            enterprise_plan_allowed = COALESCE((payload->>'enterprisePlanAllowed')::boolean, enterprise_plan_allowed)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        DROP COLUMN IF EXISTS payload
    `);

    // 6. superadmin_features_tenant_overrides_records (PK: id, existing: tenant_id)
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        ADD COLUMN IF NOT EXISTS tenant_name text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS branch_id text NULL,
        ADD COLUMN IF NOT EXISTS branch_name text NULL,
        ADD COLUMN IF NOT EXISTS module_id text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS module_name text NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        ADD COLUMN IF NOT EXISTS override_status text NOT NULL DEFAULT 'Force_Enabled',
        ADD COLUMN IF NOT EXISTS reason text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS expires_at text NULL
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'superadmin_features_tenant_overrides_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_features_tenant_overrides_records
          SET
            tenant_name = COALESCE(NULLIF(payload->>'tenantName', ''), tenant_name),
            branch_id = COALESCE(NULLIF(payload->>'branchId', ''), branch_id),
            branch_name = COALESCE(NULLIF(payload->>'branchName', ''), branch_name),
            module_id = COALESCE(NULLIF(payload->>'moduleId', ''), module_id),
            module_name = COALESCE(NULLIF(payload->>'moduleName', ''), module_name),
            override_status = COALESCE(NULLIF(payload->>'overrideStatus', ''), override_status),
            reason = COALESCE(NULLIF(payload->>'reason', ''), reason),
            updated_by = COALESCE(NULLIF(payload->>'updatedBy', ''), updated_by),
            expires_at = COALESCE(NULLIF(payload->>'expiresAt', ''), expires_at)
          WHERE payload IS NOT NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_sa_features_overrides_tenant_module
      ON public.superadmin_features_tenant_overrides_records (tenant_id, module_id)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_features_tenant_overrides_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'tenantId', tenant_id, 'tenantName', tenant_name, 'branchId', branch_id, 'branchName', branch_name,
        'moduleId', module_id, 'moduleName', module_name, 'overrideStatus', override_status,
        'reason', reason, 'updatedAt', updated_at, 'updatedBy', updated_by, 'expiresAt', expires_at
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_features_overrides_tenant_module`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        DROP COLUMN IF EXISTS expires_at, DROP COLUMN IF EXISTS updated_by, DROP COLUMN IF EXISTS reason,
        DROP COLUMN IF EXISTS override_status, DROP COLUMN IF EXISTS module_name, DROP COLUMN IF EXISTS module_id,
        DROP COLUMN IF EXISTS branch_name, DROP COLUMN IF EXISTS branch_id, DROP COLUMN IF EXISTS tenant_name
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_features_overview_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'moduleId', module_id, 'key', module_key, 'name', name, 'description', description,
        'category', category, 'minPlanTier', min_plan_tier, 'apiEndpoints', api_endpoints,
        'platformDefault', platform_default, 'starterPlanAllowed', starter_plan_allowed,
        'professionalPlanAllowed', professional_plan_allowed, 'enterprisePlanAllowed', enterprise_plan_allowed,
        'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        DROP COLUMN IF EXISTS enterprise_plan_allowed, DROP COLUMN IF EXISTS professional_plan_allowed,
        DROP COLUMN IF EXISTS starter_plan_allowed, DROP COLUMN IF EXISTS platform_default,
        DROP COLUMN IF EXISTS api_endpoints, DROP COLUMN IF EXISTS min_plan_tier,
        DROP COLUMN IF EXISTS category, DROP COLUMN IF EXISTS description, DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS module_key
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_support_tickets_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'libraryId', library_id, 'tenantName', tenant_name, 'category', category,
        'priority', priority, 'subject', subject, 'desc', description, 'contact', contact,
        'phone', phone, 'email', email, 'status', status, 'assignedTo', assigned_to,
        'escalatedTo', escalated_to, 'escalation', escalation, 'resolutionNotes', resolution_notes,
        'resolution', resolution, 'internalNotes', internal_notes, 'attachmentsList', attachments_list,
        'timeLimitedAccess', time_limited_access, 'messages', messages, 'replies', replies,
        'hasAttachment', has_attachment, 'slaBreach', sla_breach, 'createdAt', created_at, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_support_tickets_status_priority`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_support_tickets_records
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS sla_breach, DROP COLUMN IF EXISTS has_attachment,
        DROP COLUMN IF EXISTS replies, DROP COLUMN IF EXISTS messages, DROP COLUMN IF EXISTS time_limited_access,
        DROP COLUMN IF EXISTS attachments_list, DROP COLUMN IF EXISTS internal_notes, DROP COLUMN IF EXISTS resolution,
        DROP COLUMN IF EXISTS resolution_notes, DROP COLUMN IF EXISTS escalation, DROP COLUMN IF EXISTS escalated_to,
        DROP COLUMN IF EXISTS assigned_to, DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS email,
        DROP COLUMN IF EXISTS phone, DROP COLUMN IF EXISTS contact, DROP COLUMN IF EXISTS description,
        DROP COLUMN IF EXISTS subject, DROP COLUMN IF EXISTS priority, DROP COLUMN IF EXISTS category,
        DROP COLUMN IF EXISTS tenant_name, DROP COLUMN IF EXISTS library_id
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_templates_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_notifications_templates_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'category', category, 'name', name, 'description', description,
        'defaultPriority', default_priority, 'supportedChannels', supported_channels,
        'variables', variables, 'channelTemplates', channel_templates,
        'lastModified', last_modified, 'modifiedBy', modified_by, 'active', active, 'updatedAt', updated_at
      ))
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_templates_records
        DROP COLUMN IF EXISTS active, DROP COLUMN IF EXISTS modified_by, DROP COLUMN IF EXISTS last_modified,
        DROP COLUMN IF EXISTS channel_templates, DROP COLUMN IF EXISTS variables, DROP COLUMN IF EXISTS supported_channels,
        DROP COLUMN IF EXISTS default_priority, DROP COLUMN IF EXISTS description, DROP COLUMN IF EXISTS name, DROP COLUMN IF EXISTS category
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_notifications_dispatch_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'category', category, 'title', title, 'message', message,
        'targetScope', target_scope, 'targetAccountId', target_account_id, 'targetRole', target_role,
        'targetAccount', target_account, 'targetRecipient', target_recipient, 'channels', channels,
        'priority', priority, 'status', status, 'failureReason', failure_reason, 'retryCount', retry_count,
        'maxRetries', max_retries, 'createdAt', created_at, 'sentAt', sent_at, 'deliveredAt', delivered_at,
        'lastRetryAt', last_retry_at, 'idempotencyKey', idempotency_key, 'read', is_read
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_notif_dispatch_status_scope`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_notifications_dispatch_records
        DROP COLUMN IF EXISTS is_read, DROP COLUMN IF EXISTS idempotency_key, DROP COLUMN IF EXISTS last_retry_at,
        DROP COLUMN IF EXISTS delivered_at, DROP COLUMN IF EXISTS sent_at, DROP COLUMN IF EXISTS created_at,
        DROP COLUMN IF EXISTS max_retries, DROP COLUMN IF EXISTS retry_count, DROP COLUMN IF EXISTS failure_reason,
        DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS priority, DROP COLUMN IF EXISTS channels,
        DROP COLUMN IF EXISTS target_recipient, DROP COLUMN IF EXISTS target_account, DROP COLUMN IF EXISTS target_role,
        DROP COLUMN IF EXISTS target_account_id, DROP COLUMN IF EXISTS target_scope, DROP COLUMN IF EXISTS message,
        DROP COLUMN IF EXISTS title, DROP COLUMN IF EXISTS category
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_communication_notices_records
      SET payload = jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'title', title, 'message', message, 'validTill', valid_till,
        'targetLibrariesCount', target_libraries_count, 'status', status, 'postedBy', posted_by,
        'createdAt', created_at, 'lastBroadcastAt', last_broadcast_at, 'priority', priority, 'category', category
      ))
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_sa_comm_notices_status_updated`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        DROP COLUMN IF EXISTS category, DROP COLUMN IF EXISTS priority, DROP COLUMN IF EXISTS last_broadcast_at,
        DROP COLUMN IF EXISTS created_at, DROP COLUMN IF EXISTS posted_by, DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS target_libraries_count, DROP COLUMN IF EXISTS valid_till, DROP COLUMN IF EXISTS message, DROP COLUMN IF EXISTS title
    `);
  }
}
