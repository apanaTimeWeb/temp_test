// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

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

  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.mfa.view')) {
      throw new ForbiddenException('SECURITY.MFA.FORBIDDEN');
    }
    return this.policy;
  }

  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.mfa.update')) {
      throw new ForbiddenException('SECURITY.MFA.FORBIDDEN');
    }
    const parsed = SuperadminSecurityMfaPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
