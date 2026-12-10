// RESPONSIBILITY: Application service for security-mfa (security mfa): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityMfaCommandController | SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

export const SuperadminSecurityMfaPolicySchema = z
  .object({
    enforcedForSuperadmin: z.boolean(),
    enforcedForLibraryAdmin: z.boolean(),
    allowedMethods: z.array(z.enum(['TOTP', 'SMS_OTP', 'EMAIL_OTP', 'WEBAUTHN'])).min(1),
    graceLogins: z.coerce.number().int().min(0).max(5),
  })
  .strict();

export type SuperadminSecurityMfaPolicy = z.infer<typeof SuperadminSecurityMfaPolicySchema> & {
  readonly updatedAt: string;
};

/**
 * superadmin-security-mfa.service implementation.
 */
@Injectable()
export class SuperadminSecurityMfaService {
  private policy: SuperadminSecurityMfaPolicy = {
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: false,
    allowedMethods: ['TOTP', 'WEBAUTHN'],
    graceLogins: 1,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  /**
   * @description Executes getPolicy operation.
   * @returns Operation result.
   */
  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.view', 'SECURITY.MFA.FORBIDDEN');
    return this.policy;
  }

  /**
   * @description Executes updatePolicy operation.
   * @returns Operation result.
   */
  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.update', 'SECURITY.MFA.FORBIDDEN');
    const parsed = SuperadminSecurityMfaPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
