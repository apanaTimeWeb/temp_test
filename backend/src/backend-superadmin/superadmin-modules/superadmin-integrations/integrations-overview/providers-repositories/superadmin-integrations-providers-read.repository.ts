// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin integration providers.
// FLOW: SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository -> PostgreSQL (superadmin_integrations_providers_records)

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  appendIntegrationsAuditAndOutbox,
  extractPgCode,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import { SuperadminIntegrationsProvidersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-exceptions/superadmin-integrations-providers-exceptions.js';
import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-types/superadmin-integrations-providers-record.types.js';

export interface ProviderFilter {
  readonly environment?: string;
  readonly enabled?: boolean;
}

const PROVIDER_SELECT_COLUMNS =
  'provider_key, enabled, environment, name, category, credentials_masked, notes, updated_at';

interface IntegrationProviderRow {
  readonly provider_key: string;
  readonly enabled: boolean;
  readonly environment: IntegrationProviderRecord['environment'];
  readonly name: string | null;
  readonly category: string | null;
  readonly credentials_masked: IntegrationProviderRecord['credentialsMasked'] | string | null;
  readonly notes: string | null;
  readonly updated_at: Date | string;
}

function mapProviderRow(row: IntegrationProviderRow): IntegrationProviderRecord {
  const credentialsMasked =
    row.credentials_masked == null
      ? undefined
      : typeof row.credentials_masked === 'string'
        ? (JSON.parse(row.credentials_masked) as IntegrationProviderRecord['credentialsMasked'])
        : row.credentials_masked;
  return {
    providerKey: row.provider_key,
    enabled: Boolean(row.enabled),
    environment: row.environment,
    ...(row.name != null ? { name: row.name } : {}),
    ...(row.category != null ? { category: row.category } : {}),
    ...(credentialsMasked !== undefined ? { credentialsMasked } : {}),
    ...(row.notes != null ? { notes: row.notes } : {}),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

@Injectable()
export class SuperadminIntegrationsProvidersReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integration providers.',
      );
    }
    return this.dataSource;
  }

  async findAllAsync(filter: ProviderFilter = {}): Promise<IntegrationProviderRecord[]> {
    const ds = this.assertDataSource();
    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];

      if (filter.environment) {
        params.push(filter.environment);
        conditions.push(`environment = $${params.length}`);
      }
      if (filter.enabled !== undefined) {
        params.push(Boolean(filter.enabled));
        conditions.push(`enabled = $${params.length}`);
      }

      const rows = (await ds.query(
        `SELECT ${PROVIDER_SELECT_COLUMNS} FROM public.superadmin_integrations_providers_records
         WHERE ${conditions.join(' AND ')}
         ORDER BY provider_key ASC`,
        params,
      )) as IntegrationProviderRow[];
      return rows.map((r) => mapProviderRow(r));
    } catch (error) {
      if (error instanceof SuperadminIntegrationsProvidersInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.PROVIDERS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.PROVIDERS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.QUERY_FAILED',
        'Failed to query integration providers from PostgreSQL.',
      );
    }
  }

  async findByKeyAsync(providerKey: string): Promise<IntegrationProviderRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${PROVIDER_SELECT_COLUMNS} FROM public.superadmin_integrations_providers_records
         WHERE deleted_at IS NULL AND provider_key = $1
         LIMIT 1`,
        [providerKey],
      )) as IntegrationProviderRow[];
      return rows[0] ? mapProviderRow(rows[0]) : null;
    } catch (error) {
      if (error instanceof SuperadminIntegrationsProvidersInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.PROVIDERS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.PROVIDERS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.QUERY_FAILED',
        'Failed to load integration provider from PostgreSQL.',
      );
    }
  }

  async saveAsync(
    record: IntegrationProviderRecord,
    actor?: { actorId?: string; roleId?: string },
    encryptedCredentials?: string | null,
  ): Promise<IntegrationProviderRecord> {
    const ds = this.assertDataSource();
    try {
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = extractReturningRows<IntegrationProviderRow>(await exec(
          `INSERT INTO public.superadmin_integrations_providers_records (
             provider_key, enabled, environment, name, category, credentials_masked, notes, encrypted_credentials, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, NOW())
           ON CONFLICT (provider_key) DO UPDATE SET
             enabled = EXCLUDED.enabled,
             environment = EXCLUDED.environment,
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             credentials_masked = EXCLUDED.credentials_masked,
             notes = EXCLUDED.notes,
             encrypted_credentials = COALESCE(EXCLUDED.encrypted_credentials, public.superadmin_integrations_providers_records.encrypted_credentials),
             updated_at = NOW()
           WHERE public.superadmin_integrations_providers_records.deleted_at IS NULL
           RETURNING ${PROVIDER_SELECT_COLUMNS}`,
          [
            record.providerKey,
            Boolean(record.enabled),
            record.environment,
            record.name ?? null,
            record.category ?? null,
            record.credentialsMasked ? JSON.stringify(record.credentialsMasked) : null,
            record.notes ?? null,
            encryptedCredentials ?? null,
          ],
        ));
        if (!rows[0]) {
          throw new ConflictException({
            errorCode: 'INTEGRATIONS.PROVIDERS.CONFLICT_DELETED',
            message: 'Integration provider record is soft-deleted and cannot be updated.',
          });
        }
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'INTEGRATION_PROVIDER_UPSERT',
          eventType: 'INTEGRATION.PROVIDER.UPDATED',
          resourceType: 'integration_provider',
          resourceId: record.providerKey,
          newValue: {
            providerKey: record.providerKey,
            enabled: record.enabled,
            environment: record.environment,
          },
        });
        return mapProviderRow(rows[0]);
      });
    } catch (error) {
      if (error instanceof SuperadminIntegrationsProvidersInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.PROVIDERS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.PROVIDERS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.SAVE_FAILED',
        'Failed to persist integration provider to PostgreSQL.',
      );
    }
  }
}
