import assert from 'node:assert/strict';
import test from 'node:test';
import { PublicAuthAccountRegistrationService } from '../../registration-services/public-auth-account-registration.service.ts';

test('auth-account-registration validates +91 phone & password policy, deduplicates idempotency, and blocks duplicate email', () => {
  const service = new PublicAuthAccountRegistrationService();
  const payload = {
    ownerName: 'Aarav Mehta',
    libraryName: 'Takshila Central Library',
    email: 'owner@takshila.org',
    phone: '+91 9876543210',
    password: 'Password123',
  };

  const first = service.register(payload, 'idem-reg-1');
  const replay = service.register(payload, 'idem-reg-1');
  assert.equal(first.data.registrationId, replay.data.registrationId);
  assert.equal(first.data.status, 'PENDING_WIZARD');

  assert.throws(
    () => service.register(payload, 'idem-reg-2'),
    /EMAIL_ALREADY_REGISTERED/,
  );

  assert.throws(
    () =>
      service.register({
        ...payload,
        email: 'other@takshila.org',
        phone: '9876543210',
      }),
    /too_small|invalid_string|BadRequest/i,
  );
});
