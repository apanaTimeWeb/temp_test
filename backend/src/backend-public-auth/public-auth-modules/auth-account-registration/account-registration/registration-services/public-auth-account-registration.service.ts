import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { PublicAuthRegistrationRequestSchema } from '../registration-dto/public-auth-registration-request.dto.ts';

export interface RegistrationRecord {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly status: 'PENDING_WIZARD' | 'COMPLETED';
  readonly idempotencyKey: string;
  readonly createdAt: string;
}

@Injectable()
export class PublicAuthAccountRegistrationService {
  private readonly byIdempotencyKey = new Map<string, RegistrationRecord>();
  private readonly byEmail = new Map<string, RegistrationRecord>();
  private readonly byPhone = new Map<string, RegistrationRecord>();

  register(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthRegistrationRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    const key = idempotencyKey?.trim() || randomUUID();
    const existingByKey = this.byIdempotencyKey.get(key);
    if (existingByKey) {
      return {
        success: true,
        message: 'AUTH.REGISTRATION_REPLAYED',
        data: existingByKey,
      };
    }

    const emailNorm = parsed.data.email.toLowerCase();
    const phoneNorm = parsed.data.phone.replace(/\s+/g, '');
    if (this.byEmail.has(emailNorm)) {
      throw new ConflictException('AUTH.EMAIL_ALREADY_REGISTERED');
    }
    if (this.byPhone.has(phoneNorm)) {
      throw new ConflictException('AUTH.PHONE_ALREADY_REGISTERED');
    }

    const salt = randomBytes(16).toString('hex');
    scryptSync(parsed.data.password, salt, 64);

    const record: RegistrationRecord = {
      registrationId: randomUUID(),
      userId: randomUUID(),
      ownerName: parsed.data.ownerName,
      libraryName: parsed.data.libraryName,
      email: emailNorm,
      phone: parsed.data.phone,
      status: 'PENDING_WIZARD',
      idempotencyKey: key,
      createdAt: new Date().toISOString(),
    };

    this.byIdempotencyKey.set(key, record);
    this.byEmail.set(emailNorm, record);
    this.byPhone.set(phoneNorm, record);

    return {
      success: true,
      message: 'AUTH.REGISTRATION_CREATED',
      data: record,
    };
  }
}
