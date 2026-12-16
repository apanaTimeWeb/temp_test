// RESPONSIBILITY: Guard the password-policy simple-form geometry rule at the owning feature boundary.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(
    process.cwd(),
    'src/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicyPolicyPanels.tsx',
  ),
  'utf8',
);

describe('security_password_policy simple form layout', () => {
  it('keeps the policy form layout organized and responsive', () => {
    expect(source).toContain('space-y-4');
    expect(source).toContain('grid grid-cols-1 sm:grid-cols-2');
  });
});
