import assert from 'node:assert/strict';
import test from 'node:test';
import { PublicAuthPasswordResetService } from '../../reset-services/public-auth-password-reset.service.ts';

test('auth-password-reset validates 6-digit OTP & password, prevents reuse, and revokes sessions', () => {
  const service = new PublicAuthPasswordResetService();
  service.seedOtp({
    id: 'otp-1',
    userId: 'usr-1',
    otp: '482910',
    expiresAtMs: Date.now() + 600_000,
  });

  const ok = service.resetPassword({ otp: '482910', newPassword: 'NewPassword1' }, 'idem-reset-1');
  assert.equal(ok.success, true);
  assert.equal(ok.data.sessionsRevoked, true);
  assert.deepEqual(service.getRevokedSessionUsers(), ['usr-1']);

  assert.throws(
    () => service.resetPassword({ otp: '482910', newPassword: 'NewPassword2' }),
    /OTP_INVALID_OR_EXPIRED/,
  );
  assert.throws(
    () => service.resetPassword({ otp: '12345', newPassword: 'weak' }),
    /too_small|BadRequest/i,
  );
});
