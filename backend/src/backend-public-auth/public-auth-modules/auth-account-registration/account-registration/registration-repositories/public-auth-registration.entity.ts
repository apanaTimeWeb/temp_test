// RESPONSIBILITY: MASTER_DB TypeORM entity for `public.public_auth_registrations`; owned by auth-account-registration.
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationEntity -> PostgreSQL public_auth_registrations

import { Check, Column, Entity, Index, Unique } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

import type { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

/**
 * Authoritative MASTER_DB entity for public library-owner signup intents.
 * Same-DB foreign key `FK_public_auth_registrations_users_user_id` targets `public.users(id)` (Rule 39B)
 * and is declared in migration `1796600000001-PublicAuthAccountRegistration-CreateTable.ts`.
 */
@Entity('public_auth_registrations')
@Unique('UQ_public_auth_registrations_idempotency_key', ['idempotencyKey'])
@Check('CHK_public_auth_registrations_revision', 'revision >= 0')
@Check('CHK_public_auth_registrations_status', "status IN ('PENDING_WIZARD','COMPLETED','CANCELLED')")
@Index('IDX_public_auth_registrations_user_id', ['userId'])
@Index('IDX_public_auth_registrations_email', ['email'])
@Index('IDX_public_auth_registrations_library_id', ['libraryId'])
export class PublicAuthRegistrationEntity extends BaseMasterEntity {
  /** Sanitized full name of the registering library owner. */
  @Column({ name: 'owner_name', type: 'text', nullable: false, comment: 'Sanitized owner full name.' })
  declare ownerName: string;

  /** Sanitized display name of the library to be provisioned during onboarding. */
  @Column({ name: 'library_name', type: 'text', nullable: false, comment: 'Sanitized library display name.' })
  declare libraryName: string;

  /** Normalized lowercase email used for signup deduplication. */
  @Column({ name: 'email', type: 'text', nullable: false, comment: 'Normalized lowercase owner email.' })
  declare email: string;

  /** Whitespace-normalized mobile number (`+91XXXXXXXXXX`). */
  @Column({ name: 'phone', type: 'text', nullable: false, comment: 'Normalized owner phone (+91XXXXXXXXXX).' })
  declare phone: string;

  /** Lifecycle status constrained by `CHK_public_auth_registrations_status`. */
  @Column({ name: 'status', type: 'text', nullable: false, comment: 'PENDING_WIZARD | COMPLETED | CANCELLED.' })
  declare status: `${PublicAuthRegistrationStatus}`;

  /** Client-supplied or server-generated idempotency key unique per registration row. */
  @Column({ name: 'idempotency_key', type: 'text', nullable: false, comment: 'Unique idempotency key per signup intent.' })
  declare idempotencyKey: string;

  /** Same-DB logical FK referencing `public.users(id)` (`FK_public_auth_registrations_users_user_id`). */
  @Column({ name: 'user_id', type: 'uuid', nullable: false, comment: 'FK to public.users.id (ON DELETE RESTRICT).' })
  declare userId: string;

  /** Optional MASTER_DB library UUID populated after onboarding completion. */
  @Column({ name: 'library_id', type: 'uuid', nullable: true, comment: 'Populated once onboarding provisions the library.' })
  declare libraryId: string | null;

  /** Monotonic optimistic revision counter (`>= 0`). */
  @Column({ name: 'revision', type: 'int', nullable: false, default: 0, comment: 'Optimistic revision counter (>= 0).' })
  declare revision: number;
}
