// RESPONSIBILITY: Application service for integrations-logs (integrations logs): orchestrates SuperadminIntegrationsLogsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsLogsController -> SuperadminIntegrationsLogsService -> SuperadminIntegrationsLogsStoreRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminIntegrationsLogsInternalException,
  SuperadminIntegrationsLogsNotFoundException,
  SuperadminIntegrationsLogsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-exceptions/superadmin-integrations-logs-exceptions.js';
import {
  SuperadminIntegrationsLogsStoreRepository,
  type IntegrationDiagnosticLog,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';

export type { IntegrationDiagnosticLog };

export const IntegrationLogFilterSchema = z
  .object({
    providerKey: z.string().trim().min(1).max(64).optional(),
    statusCode: z.coerce.number().int().min(100).max(599).optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

const LogIdSchema = z.string().trim().min(1).max(128);

/**
 * superadmin-integrations-logs.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsService {
  constructor(private readonly repository: SuperadminIntegrationsLogsStoreRepository) {}

  private assertRepository(): SuperadminIntegrationsLogsStoreRepository {
    if (!this.repository) {
      throw new SuperadminIntegrationsLogsInternalException(
        'INTEGRATIONS.LOGS.REPOSITORY_UNAVAILABLE',
        'Integration logs repository is not registered.',
      );
    }
    return this.repository;
  }

  seed(items: readonly IntegrationDiagnosticLog[]): void {
    this.assertRepository().seed(items);
  }

  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly IntegrationDiagnosticLog[] }> {
    assertSuperadminActor(actor, 'superadmin.integrations.logs.view', 'INTEGRATIONS.LOGS.FORBIDDEN');
    const parsedFilter = IntegrationLogFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminIntegrationsLogsValidationException(
        'INTEGRATIONS.LOGS.INVALID_FILTER',
        parsedFilter.error.message,
      );
    }
    return this.assertRepository().listAsync(parsedFilter.data);
  }

  async getById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawLogId: string,
  ): Promise<IntegrationDiagnosticLog> {
    assertSuperadminActor(actor, 'superadmin.integrations.logs.view', 'INTEGRATIONS.LOGS.FORBIDDEN');
    const parsedId = LogIdSchema.safeParse(rawLogId);
    if (!parsedId.success) {
      throw new SuperadminIntegrationsLogsValidationException(
        'INTEGRATIONS.LOGS.INVALID_LOG_ID',
        'logId must be a non-empty identifier.',
      );
    }
    const found = await this.assertRepository().findByIdAsync(parsedId.data);
    if (!found) {
      throw new SuperadminIntegrationsLogsNotFoundException(
        'INTEGRATIONS.LOGS.NOT_FOUND',
        `Integration log ${parsedId.data} was not found.`,
      );
    }
    return found;
  }
}
