// RESPONSIBILITY: Behavioral unit tests for superadmin-integrations-providers.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationsProvidersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-mappers/superadmin-integrations-providers-rag.mapper.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-repositories/superadmin-integrations-providers-read.repository.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integrations.providers.view', 'superadmin.integrations.providers.manage'],
};

test('integrations-providers configures, lists, toggles, and tests persisted providers with authz', async () => {
  const repo = new SuperadminIntegrationsProvidersReadRepository();
  repo.seed([]);
  const service = new SuperadminIntegrationsProvidersService(repo);

  const res = await service.configure(fullActor, {
    providerKey: 'RAZORPAY',
    enabled: true,
    environment: 'PRODUCTION',
  });
  assert.equal(res.enabled, true);
  assert.equal((await service.list(fullActor)).total, 1);

  const testResult = await service.testGateway(fullActor, 'RAZORPAY');
  assert.equal(testResult.status, 'CONFIGURED_READY');

  const toggled = await service.toggleById(fullActor, 'RAZORPAY', { enabled: false });
  assert.equal(toggled.enabled, false);

  const testDisabled = await service.testGateway(fullActor, 'RAZORPAY');
  assert.equal(testDisabled.status, 'DISABLED');

  const rag = SuperadminIntegrationsProvidersRagMapper.toRagDocument([toggled]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});

test('integrations-providers fails closed on uninitialized DataSource, path mismatch, and unknown provider', async () => {
  const unseededRepo = new SuperadminIntegrationsProvidersReadRepository(undefined);
  await assert.rejects(() => unseededRepo.findAllAsync(), /not initialized/i);

  const seededRepo = new SuperadminIntegrationsProvidersReadRepository();
  seededRepo.seed([]);
  const service = new SuperadminIntegrationsProvidersService(seededRepo);

  await assert.rejects(() => service.testGateway(fullActor, 'STRIPE'), /not configured/i);
  await assert.rejects(
    () =>
      service.configureById(fullActor, 'STRIPE', {
        providerKey: 'RAZORPAY',
        enabled: true,
        environment: 'PRODUCTION',
      }),
    /does not match/i,
  );
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
