// RESPONSIBILITY: Behavioral unit tests for superadmin-integrations-overview.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-mappers/superadmin-integrations-overview-rag.mapper.js';
import { SuperadminIntegrationsOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';
import { SuperadminIntegrationsOverviewApiGuardProbeService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview-api-guard-probe.service.js';
import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integrations.overview.view'],
};

function createFakeDataSource() {
  return {
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('superadmin_integrations_providers_records')) {
        return [{ total_providers: 4, healthy_providers: 3, degraded_providers: 1 }];
      }
      if (sql.includes('superadmin_integrations_logs_records')) {
        return [{ total_deliveries_24h: 89 }];
      }
      return [];
    },
  };
}

test('integrations-overview queries real PostgreSQL aggregates, projects RAG, and enforces RBAC', async () => {
  const repo = new SuperadminIntegrationsOverviewReadRepository(createFakeDataSource() as never);
  const service = new SuperadminIntegrationsOverviewService(repo);

  const summary = await service.getSummary(fullActor);
  assert.equal(summary.totalProviders, 4);
  assert.equal(summary.healthyProviders, 3);
  assert.equal(summary.degradedProviders, 1);
  assert.equal(summary.totalWebhookDeliveries24h, 89);

  const rag = SuperadminIntegrationsOverviewRagMapper.toRagDocument(summary);
  assert.equal(rag.format, 'rag');
  assert.match(rag.document, /Total Providers: 4/);

  await assert.rejects(
    () => service.getSummary({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('integrations-overview repository fails closed when DataSource is uninitialized', async () => {
  const repo = new SuperadminIntegrationsOverviewReadRepository(undefined);
  await assert.rejects(() => repo.getSummaryAsync(), /not initialized/i);
});

test('integrations-overview probe service shapes HTTP verdict from pure DB facts', async () => {
  const repo = new SuperadminIntegrationsOverviewReadRepository({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('FROM public.libraries')) return [{ id: 'lib-1', name: 'Alpha', code: 'ALP', status: 'ACTIVE' }];
      if (sql.includes('superadmin_saas_subscriptions')) return [{ tier_type: 'STARTER', api_access: false }];
      if (sql.includes('superadmin_api_access_keys_records')) return [{ active_keys: 2 }];
      return [];
    },
  } as never);
  const probeService = new SuperadminIntegrationsOverviewApiGuardProbeService(repo);
  const res = await probeService.evaluateProbe(fullActor, {
    libraryId: 'lib-1',
    endpoint: '/api/v1/integrations/gateways/ping',
    method: 'GET',
    scenario: 'authorized',
  } as never);
  assert.equal(res.data.status, 403);
  assert.equal(res.data.allowed, false);
  assert.equal(res.data.responsePayload.errorCode, 'FEATURE_DISABLED');
});
