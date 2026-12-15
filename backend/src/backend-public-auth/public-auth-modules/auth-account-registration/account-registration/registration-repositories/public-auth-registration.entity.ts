// RESPONSIBILITY: MASTER_DB TypeORM entity for `public.public_auth_registrations`; owned by auth-account-registration.
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationEntity -> PostgreSQL public_auth_registrations

import { Check, Column, Entity, Index, Unique } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('public_auth_registrations')
@Unique('UQ_public_auth_registrations_idempotency_key', ['idempotencyKey'])
@Check('CHK_public_auth_registrations_revision', 'revision >= 0')
@Check('CHK_public_auth_registrations_status', "status IN ('PENDING_WIZARD','COMPLETED','CANCELLED')")
@Index('IDX_public_auth_registrations_user_id', ['userId'])
@Index('IDX_public_auth_registrations_email', ['email'])
@Index('IDX_public_auth_registrations_library_id', ['libraryId'])
export class PublicAuthRegistrationEntity extends BaseMasterEntity {
  @Column({ name: 'owner_name', type: 'text', nullable: false })
  declare ownerName: string;

  @Column({ name: 'library_name', type: 'text', nullable: false })
  declare libraryName: string;

  @Column({ name: 'email', type: 'text', nullable: false })
  declare email: string;

  @Column({ name: 'phone', type: 'text', nullable: false })
  declare phone: string;

  @Column({ name: 'status', type: 'text', nullable: false })
  declare status: string;

  @Column({ name: 'idempotency_key', type: 'text', nullable: false })
  declare idempotencyKey: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  declare userId: string;

  @Column({ name: 'library_id', type: 'uuid', nullable: true })
  declare libraryId: string | null;

  @Column({ name: 'revision', type: 'int', nullable: false, default: 0 })
  declare revision: number;
}
