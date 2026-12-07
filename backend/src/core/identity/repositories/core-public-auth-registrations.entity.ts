// RESPONSIBILITY: MASTER_DB persistence schema for public_auth_registrations; owned exclusively by platform identity.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for public_auth_registrations; owned exclusively by platform identity.
 * Bridges public signup (ownerName, libraryName, email, phone) to setup-wizard completion & libraries row.
 */
@Entity('public_auth_registrations')
@Unique('UQ_public_auth_registrations_idempotency_key', ['idempotencyKey'])
@Check('CHK_public_auth_registrations_owner_len', 'length(btrim(owner_name)) >= 2')
@Check('CHK_public_auth_registrations_library_len', 'length(btrim(library_name)) >= 2')
@Check('CHK_public_auth_registrations_email_len', 'length(btrim(email)) > 0')
@Check('CHK_public_auth_registrations_phone_format', "phone ~ '^\\+91\\s?[0-9]{10}$'")
@Check('CHK_public_auth_registrations_status', "status IN ('PENDING_WIZARD','COMPLETED','EXPIRED','REJECTED')")
@Check('CHK_public_auth_registrations_revision', 'revision >= 0')
@Index('IDX_public_auth_registrations_user_id', ['userId'])
@Index('IDX_public_auth_registrations_library_id', ['libraryId'])
@Index('IDX_public_auth_registrations_status', ['status'])
@Index('UQ_public_auth_registrations_active_email', ['email'], {
  unique: true,
  where: "deleted_at IS NULL AND status IN ('PENDING_WIZARD','COMPLETED')",
})
export class CorePublicAuthRegistrationEntity extends BaseMasterEntity {
  @Column({ name: 'owner_name', type: 'text', nullable: false, comment: 'Registered owner full name.' })
  declare ownerName: string;

  @Column({ name: 'library_name', type: 'text', nullable: false, comment: 'Initial library name captured during signup.' })
  declare libraryName: string;

  @Column({ name: 'email', type: 'text', nullable: false, comment: 'Normalized signup email.' })
  declare email: string;

  @Column({ name: 'phone', type: 'text', nullable: false, comment: 'Indian E.164 phone number (+91 XXXXXXXXXX).' })
  declare phone: string;

  @Column({ name: 'status', type: 'text', nullable: false, default: 'PENDING_WIZARD', comment: 'Onboarding lifecycle status.' })
  declare status: string;

  @Column({ name: 'idempotency_key', type: 'text', nullable: false, comment: 'Client-supplied Idempotency-Key for safe retry.' })
  declare idempotencyKey: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true, comment: 'Linked CoreUsersEntity id created for owner.' })
  declare userId: string | null;

  @Column({ name: 'library_id', type: 'uuid', nullable: true, comment: 'Linked CoreLibrariesEntity id created once setup-wizard completes.' })
  declare libraryId: string | null;

  @Column({ name: 'revision', type: 'int', nullable: false, default: 0, comment: 'Optimistic concurrency revision.' })
  declare revision: number;

  @ManyToOne('CoreUsersEntity', { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_public_auth_registrations_users_user_id' })
  declare userIdRelation: unknown;

  @ManyToOne('CoreLibrariesEntity', { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: 'library_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_public_auth_registrations_libraries_library_id' })
  declare libraryIdRelation: unknown;
}
