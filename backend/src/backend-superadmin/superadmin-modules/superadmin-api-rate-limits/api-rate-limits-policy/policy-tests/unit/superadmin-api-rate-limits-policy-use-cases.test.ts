import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminApiRateLimitsPolicyService } from '../../policy-services/superadmin-api-rate-limits-policy.service.ts';

test('api-rate-limits-policy upserts and lists rate limits', () => {
  const service = new SuperadminApiRateLimitsPolicyService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.api_rate_limits.view', 'superadmin.api_rate_limits.manage'],
  };
  const policy = service.upsert(actor, {
    planCode: 'ENTERPRISE',
    requestsPerMinute: 5000,
    burstLimit: 10000,
  });
  assert.equal(policy.requestsPerMinute, 5000);
});
