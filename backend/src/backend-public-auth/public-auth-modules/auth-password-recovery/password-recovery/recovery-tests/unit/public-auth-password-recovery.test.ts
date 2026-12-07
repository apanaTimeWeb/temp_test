import assert from 'node:assert/strict';
import test from 'node:test';
import { PublicAuthPasswordRecoveryService } from '../../recovery-services/public-auth-password-recovery.service.ts';

test('auth-password-recovery returns identical non-leaking response for known and unknown identities', () => {
  const service = new PublicAuthPasswordRecoveryService();
  service.seedIdentity('owner@takshila.org', 'usr-1', 'EMAIL');

  const known = service.requestRecovery({ identity: 'owner@takshila.org' }, 'idem-rec-1');
  const unknown = service.requestRecovery({ identity: 'nobody@unknown.org' }, 'idem-rec-2');

  assert.equal(known.success, true);
  assert.equal(unknown.success, true);
  assert.equal(known.message, unknown.message);
  assert.equal(service.getIssuedOtpCount(), 1);
});
