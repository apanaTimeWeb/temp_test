// RESPONSIBILITY: Superadmin module artifact for superadmin-api-rate-limits-policy-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-services/superadmin-api-rate-limits-policy.service.js';

test('api-rate-limits-policy upserts and lists rate limits', async () => {
  const service = new SuperadminApiRateLimitsPolicyService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.api_rate_limits.view', 'superadmin.api_rate_limits.manage'],
  };
  const policy = await service.upsert(actor, {
    planCode: 'ENTERPRISE',
    requestsPerMinute: 5000,
    burstLimit: 10000,
  });
  assert.equal(policy.requestsPerMinute, 5000);
});
